require 'json'
require 'uri'
require 'psych'

def hostname(value)
  return if value.empty?

  domain = value.downcase
  labels = domain.split('.', -1)
  valid = domain.length <= 253 && labels.size >= 2 &&
          labels.last.match?(/[a-z]/) &&
          labels.all? { |label| label.match?(/\A[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\z/) }
  raise ArgumentError, 'Enter a DNS hostname such as news.example.org.' unless valid

  domain
end

def mapping_value(mapping, key)
  raise ArgumentError, "Expected a YAML mapping for #{key}." unless mapping.is_a?(Psych::Nodes::Mapping)

  matches = mapping.children.each_slice(2).select { |name, _| name.is_a?(Psych::Nodes::Scalar) && name.value == key }
  raise ArgumentError, "Expected exactly one YAML key named #{key}." unless matches.one?

  matches.first.last
end

def update_yaml(file, values, section: nil)
  original = File.read(file, encoding: 'UTF-8')
  documents = Psych.parse_stream(original, filename: file).children
  raise ArgumentError, "#{file}: expected one YAML document." unless documents.one?

  root = documents.first.root
  mapping = section ? mapping_value(root, section) : root
  expected = Psych.safe_load(original, filename: file)
  fields = section ? expected.fetch(section) : expected
  lines = original.lines
  fields_to_edit = values.filter_map do |key, value|
    node = mapping_value(mapping, key)
    unless node.is_a?(Psych::Nodes::Scalar) && node.start_line == node.end_line
      raise ArgumentError, "#{file}: #{key} must be a single-line scalar."
    end
    next if fields[key] == value

    fields[key] = value
    [node, value]
  end
  fields_to_edit.sort_by { |node, _| [node.start_line, node.start_column] }.reverse_each do |node, value|
    lines[node.start_line][node.start_column...node.end_column] = JSON.generate(value)
  end
  updated = lines.join
  unless Psych.safe_load(updated, filename: file) == expected
    raise ArgumentError, "#{file}: could not update settings without changing other values."
  end

  updated
end

begin
  repository = ENV.fetch('GITHUB_REPOSITORY')
  owner, repo = repository.split('/', 2)
  branch = ENV.fetch('DEFAULT_BRANCH')
  check = ARGV == ['--check']
  unless check
    raw_name = ENV.fetch('AFFILIATE_NAME')
    name = raw_name.strip
    raise ArgumentError, 'Enter a nonblank affiliate name without control characters.' if name.empty? || raw_name.match?(/[[:cntrl:]]/)
  end

  requested = hostname(ENV.fetch('CUSTOM_DOMAIN', '').strip)
  registered = hostname(ENV.fetch('PAGES_DOMAIN', '').strip)
  cname = hostname(File.file?('CNAME') ? File.read('CNAME').strip : '')
  if registered && [requested, cname].compact.any? { |domain| domain != registered }
    raise ArgumentError, 'Custom domain conflicts with Pages settings. Resolve the domain under Settings → Pages and in CNAME.'
  end
  domain = requested || cname || registered
  pages_host = "#{owner.downcase}.github.io"
  root_site = repo.casecmp?(pages_host)
  inherited_domain = hostname(ENV.fetch('PAGES_OWNER_DOMAIN', '')) unless root_site
  url = "https://#{domain || inherited_domain || pages_host}"
  baseurl = domain || root_site ? '' : "/#{repo}"
  if check
    expected_site = ENV.fetch('SITE_URL', '')
    unless expected_site.empty?
      expected = URI(expected_site)
      url, baseurl = expected.origin, expected.path
    end
    config = Psych.safe_load_file('_config.yml')
    unless config.values_at('url', 'baseurl') == [url, baseurl]
      abort "Expected _config.yml url to be #{url} and baseurl to be #{baseurl.inspect}. Rerun Bootstrap."
    end
    exit
  end

  site = update_yaml('_config.yml', { 'title' => name, 'url' => url, 'baseurl' => baseurl })
  admin = update_yaml('admin/config.yml', { 'repo' => repository, 'branch' => branch }, section: 'backend')
  { '_config.yml' => site, 'admin/config.yml' => admin, 'CNAME' => domain && "#{domain}\n" }.each do |file, content|
    File.write(file, content) if content && (!File.exist?(file) || File.binread(file) != content.b)
  end
  File.open(ENV['GITHUB_OUTPUT'], 'a') { |output| output.puts("site_url=#{url}#{baseurl}", "domain=#{domain}") } if ENV['GITHUB_OUTPUT']
rescue ArgumentError, KeyError, Psych::Exception => error
  abort error.message
end
