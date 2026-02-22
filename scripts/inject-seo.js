const fs = require('fs');
const path = require('path');

const DIST_HTML = path.join(__dirname, '..', 'dist', 'index.html');

const SEO_TAGS = `
    <title>Manonym - Anonymous Messaging | Private Conversations, Zero Footprint</title>
    <meta name="description" content="Experience truly anonymous messaging with Manonym. No accounts, no tracking, no trace. Create self-destructing chat rooms and communicate privately. Free on iOS, Android, and web." />
    <meta name="keywords" content="anonymous messaging, private chat, encrypted messaging, self-destructing messages, anonymous chat rooms, secure communication, no tracking, privacy messaging app, disappearing messages, secret chat, anonymous text, untraceable messaging, no sign up chat, private messaging app, end to end private chat" />
    <meta name="author" content="Manonym" />
    <meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1, max-video-preview:-1" />
    <meta name="googlebot" content="index, follow" />
    <meta name="bingbot" content="index, follow" />
    <link rel="canonical" href="https://manonym.buzz" />

    <meta property="og:type" content="website" />
    <meta property="og:site_name" content="Manonym" />
    <meta property="og:title" content="Manonym - Anonymous Messaging | Private Conversations, Zero Footprint" />
    <meta property="og:description" content="Truly anonymous messaging. No accounts, no tracking, no trace. Self-destructing chat rooms with complete privacy. Free on iOS, Android, and web." />
    <meta property="og:image" content="https://manonym.buzz/manonym.buzz_open(Nest_Hub_Max).png" />
    <meta property="og:image:width" content="1280" />
    <meta property="og:image:height" content="800" />
    <meta property="og:image:type" content="image/png" />
    <meta property="og:image:alt" content="Manonym - Private anonymous messaging with self-destructing conversations" />
    <meta property="og:image" content="https://manonym.buzz/manonym.buzz_open(Nest_Hub_Max)_(1).png" />
    <meta property="og:image" content="https://manonym.buzz/manonym.buzz_open(Nest_Hub_Max)_(2).png" />
    <meta property="og:image" content="https://manonym.buzz/manonym.buzz_open(Nest_Hub_Max)_(3).png" />
    <meta property="og:image" content="https://manonym.buzz/manonym.buzz_open(Nest_Hub_Max)_(4).png" />
    <meta property="og:url" content="https://manonym.buzz" />
    <meta property="og:locale" content="en_US" />

    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:site" content="@manonymapp" />
    <meta name="twitter:creator" content="@manonymapp" />
    <meta name="twitter:title" content="Manonym - Anonymous Messaging | Private Conversations, Zero Footprint" />
    <meta name="twitter:description" content="Truly anonymous messaging. No accounts, no tracking, no trace. Self-destructing chat rooms with complete privacy." />
    <meta name="twitter:image" content="https://manonym.buzz/manonym.buzz_open(Nest_Hub_Max).png" />
    <meta name="twitter:image:alt" content="Manonym - Private anonymous messaging with self-destructing conversations" />

    <meta name="application-name" content="Manonym" />
    <meta name="apple-mobile-web-app-title" content="Manonym" />
    <meta name="apple-mobile-web-app-capable" content="yes" />
    <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
    <meta name="mobile-web-app-capable" content="yes" />
    <meta name="theme-color" content="#0a0a0a" />
    <meta name="color-scheme" content="dark" />
    <meta name="msapplication-TileColor" content="#0a0a0a" />
    <meta name="msapplication-navbutton-color" content="#4CAF50" />
    <meta name="format-detection" content="telephone=no" />
    <meta http-equiv="Content-Language" content="en" />

    <link rel="apple-touch-icon" href="/assets/favicon.png" />
    <link rel="shortcut icon" href="/assets/favicon.png" />

    <script type="application/ld+json">
    {
      "@context": "https://schema.org",
      "@graph": [
        {
          "@type": "WebSite",
          "@id": "https://manonym.buzz/#website",
          "name": "Manonym",
          "url": "https://manonym.buzz",
          "description": "Anonymous messaging platform with self-destructing chat rooms",
          "inLanguage": "en-US",
          "publisher": { "@id": "https://manonym.buzz/#organization" }
        },
        {
          "@type": "Organization",
          "@id": "https://manonym.buzz/#organization",
          "name": "Manonym",
          "url": "https://manonym.buzz",
          "logo": {
            "@type": "ImageObject",
            "url": "https://manonym.buzz/assets/favicon.png",
            "width": 512,
            "height": 512
          }
        },
        {
          "@type": "WebPage",
          "@id": "https://manonym.buzz/#webpage",
          "url": "https://manonym.buzz",
          "name": "Manonym - Anonymous Messaging | Private Conversations, Zero Footprint",
          "description": "Experience truly anonymous messaging with Manonym. No accounts, no tracking, no trace. Create self-destructing chat rooms and communicate privately.",
          "isPartOf": { "@id": "https://manonym.buzz/#website" },
          "about": { "@id": "https://manonym.buzz/#organization" },
          "inLanguage": "en-US",
          "primaryImageOfPage": {
            "@type": "ImageObject",
            "url": "https://manonym.buzz/manonym.buzz_open(Nest_Hub_Max).png"
          }
        },
        {
          "@type": "SoftwareApplication",
          "@id": "https://manonym.buzz/#app",
          "name": "Manonym",
          "operatingSystem": "iOS, Android, Web",
          "applicationCategory": "CommunicationApplication",
          "applicationSubCategory": "Messaging",
          "description": "Anonymous messaging app with self-destructing chat rooms. No accounts, no tracking, no trace. Complete privacy for your conversations.",
          "offers": {
            "@type": "Offer",
            "price": "0",
            "priceCurrency": "USD",
            "availability": "https://schema.org/InStock"
          },
          "featureList": [
            "Anonymous messaging with no sign-up",
            "Self-destructing messages with customizable timers",
            "Screenshot protection and blocking",
            "End-to-end private conversations",
            "Real-time message delivery",
            "Cross-platform support for iOS, Android, and web",
            "QR code room sharing",
            "Media sharing with photos, videos, and GIFs",
            "Message reactions and replies"
          ],
          "screenshot": [
            {
              "@type": "ImageObject",
              "url": "https://manonym.buzz/manonym.buzz_open(Nest_Hub_Max).png",
              "caption": "Manonym hero - Private conversations, zero footprint"
            },
            {
              "@type": "ImageObject",
              "url": "https://manonym.buzz/manonym.buzz_open(Nest_Hub_Max)_(1).png",
              "caption": "Manonym features - Built for privacy"
            },
            {
              "@type": "ImageObject",
              "url": "https://manonym.buzz/manonym.buzz_open(Nest_Hub_Max)_(2).png",
              "caption": "Manonym - How it works in three simple steps"
            },
            {
              "@type": "ImageObject",
              "url": "https://manonym.buzz/manonym.buzz_open(Nest_Hub_Max)_(3).png",
              "caption": "Manonym footer and download section"
            },
            {
              "@type": "ImageObject",
              "url": "https://manonym.buzz/manonym.buzz_open(Nest_Hub_Max)_(4).png",
              "caption": "Manonym app interface - Create and join chat rooms"
            }
          ]
        },
        {
          "@type": "FAQPage",
          "@id": "https://manonym.buzz/#faq",
          "mainEntity": [
            {
              "@type": "Question",
              "name": "Is Manonym really anonymous?",
              "acceptedAnswer": {
                "@type": "Answer",
                "text": "Yes. Manonym requires no email, phone number, or sign-up of any kind. Your identity is never collected or stored."
              }
            },
            {
              "@type": "Question",
              "name": "Do messages really disappear?",
              "acceptedAnswer": {
                "@type": "Answer",
                "text": "Yes. You set a timer when creating a chat room. Once time expires, all messages and media are permanently deleted from our servers."
              }
            },
            {
              "@type": "Question",
              "name": "Is Manonym free to use?",
              "acceptedAnswer": {
                "@type": "Answer",
                "text": "Yes. Manonym is free to use on iOS, Android, and web. No sign-up or payment required to start chatting anonymously."
              }
            },
            {
              "@type": "Question",
              "name": "Can someone take screenshots of my conversations?",
              "acceptedAnswer": {
                "@type": "Answer",
                "text": "Manonym includes built-in screenshot protection on mobile devices to prevent others from capturing your private conversations."
              }
            },
            {
              "@type": "Question",
              "name": "How do I invite someone to chat?",
              "acceptedAnswer": {
                "@type": "Answer",
                "text": "Create a room, then share the unique 6-digit code or QR code with anyone you want to invite. They can join instantly without signing up."
              }
            }
          ]
        }
      ]
    }
    </script>`;

if (!fs.existsSync(DIST_HTML)) {
  console.error('dist/index.html not found. Run the build first.');
  process.exit(1);
}

let html = fs.readFileSync(DIST_HTML, 'utf-8');

html = html.replace(/<title>[^<]*<\/title>/, '');

const ADSENSE_SCRIPT = `
    <script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-9427942116395472" crossorigin="anonymous"></script>`;

html = html.replace('</head>', SEO_TAGS + ADSENSE_SCRIPT + '\n  </head>');

html = html.replace('<html>', '<html lang="en">');

fs.writeFileSync(DIST_HTML, html, 'utf-8');
console.log('SEO meta tags injected into dist/index.html');
