<?php
/**
 * Copy to the server as ~/domains/<domain>/lead-config.php (next to public_html, never inside it) and fill in.
 * Leave a value empty to switch that channel off. With every channel off the form answers 503.
 */
return [
    // Google Sheet: the Apps Script web app URL and the secret set in docs/google-sheet-apps-script.gs.
    'sheet_webhook' => '',
    'sheet_secret' => '',

    // Email notification. With resend_api_key it goes through resend.com; without it through the hosting's mail(),
    // and then email_from must be a mailbox on this domain (create it in hPanel, e.g. formularz@oksanamatsurakredyty.pl).
    'email_to' => '',
    'email_from' => '',
    'resend_api_key' => '',

    // Optional copy of a lead booked from an expert's profile: person id => address.
    'email_experts' => [
        // 'alina-korobko' => 'alina@example.com',
    ],
];
