require 'minitest/autorun'
require 'tmpdir'
require 'fileutils'
require 'open3'
require 'psych'
require 'rbconfig'

class ConfigureAffiliateTest < Minitest::Test
  SCRIPT = File.expand_path('../scripts/configure-affiliate.rb', __dir__)
  ROOT = File.expand_path('../..', __dir__)
  CONFIGS = %w[_config.yml admin/config.yml].freeze
  NAME = %q{Acme: "Liberty" $(local) 🗽}.freeze

  def setup
    @dir = Dir.mktmpdir
    FileUtils.mkdir_p(File.join(@dir, 'admin'))
    CONFIGS.each { |file| FileUtils.cp(File.join(ROOT, file), @dir + '/' + file) }
  end

  def teardown
    FileUtils.remove_entry(@dir)
  end

  def configure(repo: 'Acme/news', domain: '', name: NAME, pages_domain: '', owner_domain: '')
    Open3.capture2e(
      { 'AFFILIATE_NAME' => name, 'CUSTOM_DOMAIN' => domain,
        'GITHUB_REPOSITORY' => repo, 'DEFAULT_BRANCH' => 'trunk',
        'PAGES_DOMAIN' => pages_domain, 'PAGES_OWNER_DOMAIN' => owner_domain },
      RbConfig.ruby, SCRIPT, chdir: @dir
    )
  end

  def read(file)
    File.binread(File.join(@dir, file))
  end

  def write(file, value)
    File.binwrite(File.join(@dir, file), value)
  end

  def config
    Psych.safe_load(read('_config.yml'))
  end

  def test_project_site_preserves_unmanaged_configuration
    before = config
    admin_before = Psych.safe_load(read('admin/config.yml'))
    output, status = configure
    assert status.success?, output
    assert_equal before.merge('title' => NAME, 'url' => 'https://acme.github.io', 'baseurl' => '/news'), config
    admin_before['backend'].merge!('repo' => 'Acme/news', 'branch' => 'trunk')
    assert_equal admin_before, Psych.safe_load(read('admin/config.yml'))
    assert_includes read('_config.yml'), '# --- Site identity'
  end

  def test_project_inherits_owner_site_domain
    output, status = configure(owner_domain: 'acme.example.org')
    assert status.success?, output
    assert_equal ['https://acme.example.org', '/news'], config.values_at('url', 'baseurl')
    refute File.exist?(File.join(@dir, 'CNAME'))
  end

  def test_root_site
    output, status = configure(repo: 'Acme/Acme.github.io')
    assert status.success?, output
    assert_equal ['https://acme.github.io', ''], config.values_at('url', 'baseurl')
  end

  def test_custom_domain_survives_blank_rerun
    output, status = configure(domain: 'News.Example.org')
    assert status.success?, output
    assert_equal ['https://news.example.org', ''], config.values_at('url', 'baseurl')
    assert_equal "news.example.org\n", read('CNAME')
    write('admin/config.yml', read('admin/config.yml') + "# editor customization\n")
    FileUtils.mkdir_p(File.join(@dir, '_posts'))
    write('_posts/2026-11-29-test.md', 'My news')
    files = CONFIGS + %w[CNAME _posts/2026-11-29-test.md]
    snapshot = files.map { |file| read(file) }
    output, status = configure
    assert status.success?, output
    assert_equal snapshot, files.map { |file| read(file) }
  end

  def test_verification_detects_url_drift_without_writes
    output, status = configure
    assert status.success?, output
    env = { 'GITHUB_REPOSITORY' => 'Acme/news', 'DEFAULT_BRANCH' => 'trunk' }
    verify = -> { Open3.capture2e(env, RbConfig.ruby, SCRIPT, '--check', chdir: @dir) }
    output, status = verify.call
    assert status.success?, output
    drifted = read('_config.yml').sub('"/news"', '"/other"')
    write('_config.yml', drifted)
    output, status = verify.call
    refute status.success?
    assert_match(/Expected _config.yml url/, output)
    assert_equal drifted, read('_config.yml')
  end

  def test_existing_pages_domain_and_conflict
    output, status = configure(pages_domain: 'news.example.org')
    assert status.success?, output
    assert_equal 'https://news.example.org', config['url']
    output, status = configure(pages_domain: 'other.example.org')
    refute status.success?
    assert_match(/conflict/i, output)
    assert_equal "news.example.org\n", read('CNAME')
  end

  def test_invalid_inputs_leave_configs_intact
    snapshot = CONFIGS.map { |file| read(file) }
    cases = [{ name: '  ' }, { name: "a\nb" }] +
            %w[https://example.org example.org/path example.org:443 -bad.org 127.0.0.1].map { |domain| { domain: domain } }
    cases.each do |inputs|
      output, status = configure(**inputs)
      refute status.success?, output
      assert_equal snapshot, CONFIGS.map { |file| read(file) }
      refute File.exist?(File.join(@dir, 'CNAME'))
    end
  end

  def test_invalid_second_config_leaves_first_intact
    ['', 'backend: [', read('admin/config.yml').sub('  branch: main', "  branch: main\n  branch: duplicate")].each do |bad|
      write('admin/config.yml', bad)
      original = read('_config.yml')
      output, status = configure
      refute status.success?
      refute_match(/NoMethodError/, output)
      assert_equal original, read('_config.yml')
      assert_equal bad, read('admin/config.yml')
    end
  end
end
