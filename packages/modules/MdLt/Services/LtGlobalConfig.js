
    const ltTokenName = "<?= ApiTokenDetails::tokenName(); ?>";

    // Global Server & API Configuration
    window.LT_CONFIG = window.LT_CONFIG || {
        baseUrl: "<?= ApiTokenDetails::backEndBaseUrl(); ?>",
        siteHostAddress: "<?= ltSiteHostAddress(); ?>",
        token: localStorage.getItem(`${ltTokenName}`)
    };

    // Hydrated Site Information
    window.LT_SITE_INFO = <?= json_encode([
        'siteName'        => ltSiteName(),
        'siteTitle'       => ltSiteTitle(),
        'pageTitle'       => ltPageTitle(),
        'siteAlias'       => ltSiteAlias(),
        'siteCopyright'   => ltSiteCopyright(),
        'siteEmail'       => ltSiteEmail(),
        'siteEmail2'      => ltSiteEmail2(),
        'sitePhone'       => ltSitePhone(),
        'sitePhone2'      => ltSitePhone2(),
        'openHour'        => ltSiteOpenHour(),
        'closedHour'      => ltSiteClosedHour(),
        'logo'            => ltSiteLogo(),
        'logoUrl'         => ltSiteLogoUrl(),
        'favicon'         => ltSiteFavicon(),
        'faviconUrl'      => ltSiteFaviconUrl(),
        'siteHostAddress' => ltSiteHostAddress(),
        'siteUrl'         => ltSiteUrl(),
        'socialLinks'     => [
            'facebook'  => ltSiteFacebook(),
            'twitter'   => ltSiteTwitter(),
            'instagram' => ltSiteInstagram(),
            'linkedIn'  => ltSiteLinkedln(),
            'youtube'   => ltSiteYoutube(),
        ],
        'paths'           => [
            'themePath'  => ltThemePath(),
            'modulePath' => ltModulePath(),
            'pluginPath' => ltPluginPath(),
        ],
    ], JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE); ?>;
