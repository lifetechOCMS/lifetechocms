<?php 
use Lt\Modules\MdLt\Services\LtCsrf; 

  $ltCsrfValue = '';
  if (class_exists(LtCsrf::class)) {
      $ltCsrfValue = (string) LtCsrf::token();
  }

?>
<script>
    // Global Server & API Configuration
    window.LT_CONFIG = window.LT_CONFIG || <?= json_encode([
        'baseUrl'         => ApiTokenDetails::backEndBaseUrl(),
        'siteHostAddress' => ltSiteHostAddress(),
        'tokenName' =>  ApiTokenDetails::tokenName(),
        'csrfTokenValue' => $ltCsrfValue, 
    ], JSON_UNESCAPED_SLASHES |
       JSON_UNESCAPED_UNICODE |
       JSON_HEX_TAG |
       JSON_HEX_AMP |
       JSON_HEX_APOS |
       JSON_HEX_QUOT); ?>;
</script>