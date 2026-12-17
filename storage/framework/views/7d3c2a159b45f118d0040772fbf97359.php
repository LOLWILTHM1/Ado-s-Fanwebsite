<!DOCTYPE html>
<html lang="en">

<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
    <meta name="csrf-token" content="<?php echo e(csrf_token()); ?>">
    <title>ADO</title>
    <link rel="icon" type="image/png" href="<?php echo e(asset('assets/favicon.png')); ?>">

    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link
        href="https://fonts.googleapis.com/css2?family=Dela+Gothic+One&family=Rock+Salt&family=Zen+Kaku+Gothic+New:wght@400;700&display=swap"
        rel="stylesheet">

    <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.3/dist/css/bootstrap.min.css" rel="stylesheet">
    <link rel="stylesheet" href="<?php echo e(asset('css/ado.css')); ?>">
</head>

<body>
    
    <div class="beam"></div>
    <div class="beam b2"></div>
    <div id="spot"></div>
    <div id="grain"></div>

    <header>
        <a class="logo d gl" data-t="ADO" href="#home">ADO</a>

        <nav id="nav">
            <a href="#home" data-i18n="home">HOME</a>
            <a href="#biography" data-i18n="biography">BIOGRAPHY</a>
            <a href="#discography" data-i18n="discography">DISCOGRAPHY</a>
            <a href="#artworks" data-i18n="artworks">ARTWORKS</a>
            <a href="#tickets" data-i18n="tickets">TICKETS</a>
            <a href="#history" data-i18n="history">MY TICKETS</a>
        </nav>
        

        <div class="account-section">
            <button class="auth" id="authb" data-a="auth">LOGIN</button>
            <a href="#profile" class="account-avatar-link" id="navAvatarLink">
                <img id="navAvatar" src="" alt="My profile">
                <span id="navAvatarFallback">?</span>
            </a>
        </div>

        <a href="#profile" class="account-avatar-link">
            <img id="navAvatar" src="" alt="My profile">
        </a>

        <a href="#settings" class="settings-nav" aria-label="Personal Settings" title="Personal Settings">
            <span class="settings-icon">⚙</span>
        </a>

        <button id="burger" aria-label="Menu">
            <i></i>
            <i></i>
        </button>
    </header>

    <main id="app"></main>

    <footer>
        <div class="container">
            <div class="row">
                <div class="col-12">
                    © 2026 ADO Fan Website. All Rights Reserved.
                    <br>
                    This is an unofficial fan-made website and is not affiliated with
                    Ado, her management, or her record label.
                    <br>
                    All artist names, music, images, and related trademarks belong to their
                    respective owners.
                </div>
            </div>
        </div>
    </footer>

    <div id="ov"></div>
    <div id="toast"></div>

    <audio
        id="bgMusic"
        src="<?php echo e(asset('audio/background.mp3')); ?>"
        loop
        preload="none">
    </audio>
    <script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2"></script>
    <script src="<?php echo e(asset('js/supabase.js')); ?>"></script>
    <script src="<?php echo e(asset('js/translations.js')); ?>"></script>
    <script src="<?php echo e(asset('js/ado.js')); ?>"></script>

</body>

</html><?php /**PATH C:\Users\Wilson\OneDrive\Website\Ado's Website\ado-web\resources\views/ado.blade.php ENDPATH**/ ?>