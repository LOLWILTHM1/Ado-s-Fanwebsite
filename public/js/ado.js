(function () {
  // ============================================================
  // 1. DOM HELPERS AND ELEMENT REFERENCES
  // ============================================================

  var $ = function (s) {
      return document.querySelector(s);
    },
    app = $("#app"),
    ov = $("#ov");
  
async function authRequest(url, data = null) {
    const token = document.querySelector('meta[name="csrf-token"]');

    if (!token) {
        throw new Error("CSRF token not found in the page.");
    }

    const response = await fetch(url, {
        method: data ? "POST" : "GET",
        headers: {
            "Content-Type": "application/json",
            "Accept": "application/json",
            "X-CSRF-TOKEN": token.content,
            "X-Requested-With": "XMLHttpRequest"
        },
        credentials: "same-origin",
        body: data ? JSON.stringify(data) : null
    });

    const result = await response.json();

    if (!response.ok) {
        throw result;
    }

    // Keep the page's CSRF token synchronized with Laravel.
    if (result.csrf_token) {
        token.content = result.csrf_token;
    }

    return result;
}

  // ============================================================
  // 2. APPLICATION STATE
  // ============================================================

  var S = { user: null, orders: [] },
    after = "home",
    cur = 0,
    playing = false,
    song = 0,
    albumData = [],
    songData = [],
    albumAudio = new Audio(),
    discographyLoaded = false,
    sel = { show: null, tier: 0, qty: 1 },
    mode = "login";

  // ============================================================
  // 3. LOAD AND SAVE LOCAL DATA
  // ============================================================

    try {
        S.orders = JSON.parse(localStorage.getItem("ado_o")) || [];
    } catch (e) {
        S.orders = [];
    }

  // ============================================================
  // 4. UTILITY FUNCTIONS
  // ============================================================

    function save() {
        try {
            localStorage.setItem("ado_o", JSON.stringify(S.orders));
        } catch (e) {}
    }

  function esc(s) {
    return String(s).replace(/[&<>"]/g, function (c) {
      return {
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;"
      }[c];
    });
  }

  function getAlbumCover(album) {
    if (!album.cover) return "";

    return db.storage
        .from("album-covers")
        .getPublicUrl(album.cover)
        .data.publicUrl;
}

  function toast(m) {
    var t = $("#toast");

    t.textContent = translate(m);
    t.classList.add("on");

    clearTimeout(toast.h);

    toast.h = setTimeout(function () {
      t.classList.remove("on");
    }, 2600);
  }

  function yen(n) {
    return "¥" + n.toLocaleString("en-US");
  }

  function H(a, b) {
    return (
      '<p class="note rv">' +
      a +
      '</p><h2 class="t d rv">' +
      b +
      '</h2><svg class="scr" viewBox="0 0 300 20"><path d="M2 12C60 2 90 20 150 8S250 16 298 6"/></svg>'
    );
  }

  // ============================================================
  // 5. WEBSITE DATA
  // EDIT CONCERTS, PRICES, ALBUMS AND SONGS HERE
  // ============================================================

  // Concert information
  var SH = [
    {
      id: "s1",
      d: "2027-03-14",
      c: "Tokyo",
      v: "Sample Arena",
      n: "Voice Without A Face"
    },
    {
      id: "s2",
      d: "2027-04-02",
      c: "Jakarta",
      v: "Sample Hall",
      n: "Voice Without A Face"
    },
    {
      id: "s3",
      d: "2027-05-21",
      c: "Los Angeles",
      v: "Sample Theater",
      n: "Voice Without A Face"
    },
  ];

  var TR = [
    ["Standing", 12000],
    ["Reserved", 16000],
    ["VIP Backlight", 38000],
  ];

  var AL = [
    [
        "Kyōgen",
        "2022-01-26",
        "#2C2E47,#91C1E7",
        [
            "Readymade",
            "Odo",
            "Domestic De Violence",
            "FREEDOM",
            "Fireworks",
            "Aitakute",
            "Lucky Bruto",
            "Gira Gira",
            "Ashura-chan",
            "KokoroToIuNaNoFukakai",
            "Usseewa",
            "Motherland",
            "Kagakushu",
            "Yoru No Pierrot"
        ]
    ],
    [
        "Uta’s Songs: One Piece Film Red",
        "Aug 2022",
        "#64414A,#D3B8C1",
        [
            "New Genesis",
            "I'm Invincible",
            "Backlight",
            "Fleeting Lullaby",
            "Tot Musica",
            "The World's Continuation",
            "Where the Wind Blows",
            "BINKUSUNO SAKE"
        ]
    ],
    [
        "Ado’s Utattemita Album",
        "2023-12-13",
        "#171D3E,#BDBED3",
        [
            "Dried Flowers",
            "Kazarijyanainoyonamidawa",
            "Aishite Aishite Aishite",
            "Crime and Punishment",
            "Kawaikute Gomen",
            "Villain",
            "God-ish",
            "unravel",
            "Buriki No Dance",
            "Dawn and Fireflies"
        ]
    ],
    [
        "Zanmu",
        "2024-07-10",
        "#141325,#CAF6FE",
        [
            "Nukegara",
            "missing",
            "DIGNITY",
            "Chocolat Cadabra",
            "Kura Kura",
            "I'm a Controversy",
            "Rebellion",
            "All Night Radio",
            "Himawari",
            "Eien No Akuruhi",
            "MIRROR",
            "RuLe",
            "Show",
            "Ibara",
            "Value",
            "0"
        ]
    ],
];

var SG = AL[cur][3];

  function sd(s) {
    var d = new Date(s.d + "T00:00:00");

    return (
      '<div class="dt">' +
      d.getDate() +
      "<small>" +
      d.toLocaleString("en-US", {
        month: "short"
      }).toUpperCase() +
      " " +
      d.getFullYear() +
      "</small></div>"
    );
  }

  // ============================================================
  // 6. PAGE TEMPLATES
  // Each property returns the HTML for one website page.
  // ============================================================

  var V = {

    // ----------------------------------------------------------
    // HOME PAGE
    // ----------------------------------------------------------

    home: function () {
    var s = SH[0];

    return (
        '<section class="hero">' +
        '<div>' +
            '<span class="note stk">ERROR 404</span>' +
            '<h1 class="d gl" data-t="ADO">ADO</h1>' +
            '<p class="tag">FACE NOT FOUND. VOICE FOUND.</p>' +
            '<a class="btn" href="#tickets">GET TICKETS</a> &nbsp; ' +
            '<a class="btn ghost" href="#discography">PLAY THE DISC</a>' +
        '</div>' +

        '<div class="fig">' +
            '<div class="slot sil">' +
                '<img src="/assets/ado.jpg" alt="Ado">' +
            '</div>' +
            '<span class="vt">顔なし、声あり。</span>' +
        '</div>' +
        '</section>' +

        '<div class="mq">' +
        '<span>' +
            'NO FACE ・ ALL VOICE ・ 声 ・ NO FACE ・ ALL VOICE ・ 声 ・ ' +
            'NO FACE ・ ALL VOICE ・ 声 ・ NO FACE ・ ALL VOICE ・ 声 ・ ' +
        '</span>' +
        '</div>' +

        '<div class="stats rv">' +
        '<div>' +
            '<b data-n="17">0</b>' +
            '<span>years old at her debut with “Usseewa”</span>' +
        '</div>' +
        '<div>' +
            '<b data-n="34">0</b>' +
            '<span>shows on the 2025 Hibana world tour</span>' +
        '</div>' +
        '<div>' +
            '<b data-n="500">0</b>' +
            '<span>thousand fans reached on that tour (approx.)</span>' +
        '</div>' +
        '</div>' +

        '<div class="tiles rv">' +
        '<a class="tile" href="#biography">' +
            '<small>01</small>' +
            '<h3 class="d">BIOGRAPHY</h3>' +
            '<p>From Niconico covers to stadiums.</p>' +
        '</a>' +

        '<a class="tile" href="#discography">' +
            '<small>02</small>' +
            '<h3 class="d">DISCOGRAPHY</h3>' +
            '<p>Drop the needle. Spin the disc.</p>' +
        '</a>' +

        '<a class="tile" href="#tickets">' +
            '<small>03</small>' +
            '<h3 class="d">TICKETS</h3>' +
            '<p>Next up: ' +
            s.c +
            ', ' +
            s.d +
            '.</p>' +
        '</a>' +
        '</div>'
    );
    },

    // ----------------------------------------------------------
    // BIOGRAPHY TIMELINE
    // ----------------------------------------------------------

        biography: function () {
            var T = [
                ["2002", "Born on October 24 in Tokyo, Japan."],

                ["2017", "Starts singing as an utaite on Niconico, uploading a cover of “Kimi no Taion”."],

                [
                "2020",
                "Debuts on October 23 with the single “Usseewa”, written by Vocaloid producer Syudou. She was 17.",
                ],

                ["2021", "“Usseewa” reaches number one on the Billboard Japan Hot 100 in March."],

                [
                "2022",
                "First album Kyōgen arrives in January. She becomes the singing voice of Uta in One Piece Film: Red; Uta’s Songs follows in August.",
                ],

                [
                "2024",
                "First world tour “Wish”, a two-day show at Japan National Stadium (a first for a female solo artist), and the album Zanmu in July.",
                ],

                [
                "2024",
                "Formed and debuted the retro-horror Phantom Siita idol group in late July.",
                ],

                [
                "2025",
                "Hibana world tour: 34 shows across five continents. The best-of album Ado’s Best Adobum lands in April.",
                ],

                [
                "2026",
                'Kicked off the year by debuting in THE FIRST TAKE with a one-shot performance of "Usseewa" followed by "AiAiA" in March.',
                ],

                [
                "2026",
                'Released music video for "Vivarium" featuring her first live-action appearance and partial face silhouette, after years of anonymity.',
                ],

                [
                "2026",
                'Crossed into mainstream gaming headline by voicing Keiko Shirai in the game Stranger Than Heaven and performing the theme song in May 2026.',
                ],

                [
                "2026",
                'Her avatar, Chando, performed four virtual concerts inside Sols RNG from Roblox in November 2026.',
                ],
            ];

            return (
                '<div class="bio-layout">' +

                    '<div class="bio-left">' +

                        H("who is she?", "BIOGRAPHY") +

                        '<p class="rv" style="max-width:62ch; color:var(--soft); margin-bottom:46px">' +
                            'Ado has kept her face hidden since day one. ' +
                            'Visuals are illustrations, silhouettes and backlight; ' +
                            'the voice does the rest.' +
                        '</p>' +

                        '<div class="tl">' +

                            T.map(function (t) {
                                return (
                                    '<div class="rv"><div class="y">' +
                                    t[0] +
                                    "</div><p>" +
                                    t[1] +
                                    "</p></div>"
                                );
                            }).join("") +

                        '</div>' +

                    '</div>' +

                    '<div class="bio-right">' +
                        '<img src="/assets/SHADOW.png" alt="Ado silhouette">' +
                        '<p>THE VOICE BEHIND THE MASK</p>' +
                    '</div>' +

                '</div>'
            );
        },


    // ----------------------------------------------------------
    // DISCOGRAPHY AND MUSIC PLAYER
    // ----------------------------------------------------------
    
  discography: function () {
        if (!albumData.length) {
            return H("press play", "DISCOGRAPHY") +
                '<p class="note">Loading albums...</p>';
        }

        if (cur >= albumData.length) cur = 0;

        return (
            H("01 / SOUND ARCHIVE", "PRESS PLAY. FEEL EVERYTHING.") +

            '<div class="ds-stage rv" id="dsStage">' +

                // LEFT: vinyl + selected song details
                '<div class="ds-details">' +
                    '<div class="ds-vinyl">' +
                        '<div class="ds-record" id="dsRecord">' +
                            '<div class="ds-label">' +
                                '<img id="dsLabel" src="" alt="">' +
                            '</div>' +
                        '</div>' +
                        '<span class="ds-arm" id="dsArm"></span>' +
                    '</div>' +

                    '<span class="ds-kicker" id="dsCount"></span>' +
                    '<h2 id="dsTitle">Select a song</h2>' +
                    '<p id="dsMeta"></p>' +

                    '<div class="player-controls">' +
                        '<button class="player-control" data-a="pv" aria-label="Previous song">⏮</button>' +
                        '<button class="play-btn" data-a="pp" id="pp" aria-label="Play or pause">▶</button>' +
                        '<button class="player-control" data-a="nx" aria-label="Next song">⏭</button>' +
                    '</div>' +

                    '<div class="ds-progress" id="dsProgress"><i></i></div>' +
                    '<div class="ds-eq" id="dsEq">' + '<i></i>'.repeat(12) + '</div>' +
                '</div>' +

                // RIGHT: search + curved song list
                '<aside class="ds-panel">' +
                    '<div class="ds-search">' +
                        '<input type="text" id="dsSearch" placeholder="search songs..." autocomplete="off">' +
                        '<span>⌕</span>' +
                    '</div>' +
                    '<div class="ds-list" id="dsList"></div>' +
                '</aside>' +

            '</div>' +

            // ALBUM SELECTION (unchanged)
            '<div class="disc-albums">' +
                '<div class="disc-albums-heading">' +
                    '<span>02 / THE COLLECTION</span>' +
                    '<p>SELECT AN ALBUM</p>' +
                '</div>' +

                '<div class="albs">' +
                    albumData.map(function (x, i) {
                        return (
                            '<button class="alb rv' + (i === cur ? ' on' : '') +
                            '" data-a="al" data-v="' + i + '">' +
                                '<div class="slot">' +
                                    '<img src="' + esc(getAlbumCover(x)) +
                                    '" alt="' + esc(x.title) + '">' +
                                '</div>' +
                                '<h4>' + esc(x.title) + '</h4>' +
                                '<span>' + esc(x.date || '') + '</span>' +
                            '</button>'
                        );
                    }).join("") +
                '</div>' +
            '</div>'
        );
    },

// ----------------------------------------------------------
// COMMUNITY ARTWORK GALLERY
// ----------------------------------------------------------

artworks: function () {
    return (
        H("community creations", "ARTWORK GALLERY") +

        '<div class="art-toolbar">' +
            '<p class="note">A COLLECTION OF ARTWORKS FROM THE COMMUNITY.</p>' +
            '<button class="btn" id="openArtworkForm">+ SUBMIT ARTWORK</button>' +
        '</div>' +

        '<div class="art-grid" id="artGallery">' +
            '<p class="note">Loading artwork...</p>' +
        '</div>' +

        '<div class="art-modal" id="artModal">' +
            '<div class="art-modal-content">' +
                '<button class="art-close" id="closeArtworkForm">&times;</button>' +
                '<h2 class="d">SUBMIT ARTWORK</h2>' +
                '<p class="note">SHARE YOUR CREATION WITH THE COMMUNITY.</p>' +

                '<form id="artworkForm" class="in">' +
                    '<div class="f"><label>DISPLAY NAME</label>' +
                        '<input id="artName" maxlength="40" required placeholder="Your name"></div>' +

                    '<div class="f"><label>ARTWORK TITLE</label>' +
                        '<input id="artTitle" maxlength="100" required placeholder="Artwork title"></div>' +

                    '<div class="f"><label>DESCRIPTION</label>' +
                        '<textarea id="artDescription" maxlength="500" placeholder="Tell us about your artwork"></textarea></div>' +

                    '<div class="f"><label>IMAGE</label>' +
                        '<input id="artImage" type="file" accept="image/jpeg,image/png,image/webp" required></div>' +

                    '<p id="artError" class="er"></p>' +
                    '<button class="btn" id="artSubmit" type="submit">UPLOAD ARTWORK</button>' +
                '</form>' +
            '</div>' +
        '</div>'
    );
},

    // ----------------------------------------------------------
    // CONCERT LIST AND BOOKING BUTTONS
    // ----------------------------------------------------------

    tickets: function () {
      return (
        H("sample dates", "CONCERT TICKETS") +

        SH.map(function (s) {
          return (
            '<div class="show rv">' +
            sd(s) +
            '<div><h3 class="d">' +
            s.c.toUpperCase() +
            '<span class="chip">SAMPLE</span></h3><p>' +
            s.v +
            " · " +
            s.n +
            " · from " +
            yen(TR[0][1]) +
            '</p></div><button class="btn" data-a="buy" data-v="' +
            s.id +
            '">GET TICKETS</button></div>'
          );
        }).join("")
      );
    },

    // ----------------------------------------------------------
    // CURRENT USER TICKET HISTORY
    // ----------------------------------------------------------

    history: function () {
      var o = S.orders.filter(function (x) {
        return S.user && x.e == S.user.email;
    });

    var h = H("your stubs", "MY TICKETS");

    if (!o.length) {
        return (
            h +
            '<div class="em"><span class="note">nothing here. yet.</span><a class="btn" href="#tickets">FIND A SHOW</a></div>'
        );
    }

    return (
        h +
        o.map(function (x) {
            var s = SH.find(function (q) {
                return q.id == x.s;
            });

            if (!s) {
                return "";
            }

          return (
            '<div class="tk rv"><div class="m"><span class="st' +
            (x.x ? " x" : "") +
            '">' +

            (x.x ? "CANCELLED" : "CONFIRMED") +

            '</span><h3 class="d">' +
            s.c.toUpperCase() +
            " · " +
            s.d +
            "</h3><p>" +
            s.v +
            "<br>" +
            x.q +
            " × " +
            TR[x.t][0] +
            " · " +
            yen(x.p) +
            "<br>Order " +
            x.id +
            " · booked " +
            x.at +
            "</p>" +

            (x.x
              ? ""
              : x.c
                ? '<p class="er">Cancel this order? <button class="lnk" data-a="cy" data-v="' +
                  x.id +
                  '">yes</button> <button class="lnk" data-a="cn" data-v="' +
                  x.id +
                  '">no</button></p>'
                : '<button class="lnk" data-a="cx" data-v="' +
                  x.id +
                  '">cancel order</button>') +

            '</div><div class="s"><div class="bc"></div><span class="st">' +
            x.id +
            "</span></div></div>"
          );
        }).join("")
      );
    },

    // ----------------------------------------------------------
    // LOGIN AND REGISTRATION FORM
    // ----------------------------------------------------------

    login: function () {
        var r = mode == "register";

        return (
            H("welcome back, or not", "ACCOUNT") +

            '<form class="au rv in" id="af" novalidate>' +

                '<div class="tabs">' +

                    '<button type="button" data-a="tab" data-v="login" class="' +
                        (r ? "" : "on") +
                    '">LOGIN</button>' +

                    '<button type="button" data-a="tab" data-v="register" class="' +
                        (r ? "on" : "") +
                    '">REGISTER</button>' +

                '</div>' +

                (r
                    ? '<div class="f">' +
                        '<label>NAME</label>' +
                        '<input id="fn" name="name" maxlength="255" autocomplete="name" required>' +
                      '</div>'
                    : ""
                ) +

                '<div class="f">' +
                    '<label>EMAIL</label>' +
                    '<input id="fe" name="email" type="email" autocomplete="email" required>' +
                '</div>' +

                '<div class="f">' +
                    '<label>PASSWORD</label>' +
                    '<input id="fp" name="password" type="password" minlength="8" autocomplete="' +
                        (r ? "new" : "current") +
                    '-password" required>' +
                    '<button type="button" class="eye" data-a="eye">SHOW</button>' +
                '</div>' +

                (r
                    ? '<div class="f">' +
                        '<label>CONFIRM PASSWORD</label>' +
                        '<input id="fc" name="password_confirmation" type="password" minlength="8" autocomplete="new-password" required>' +
                      '</div>'
                    : ""
                ) +

                '<p class="er" id="er"></p>' +

                '<button class="btn" style="width:100%" type="submit">' +
                    (r ? "CREATE ACCOUNT" : "ENTER") +
                '</button>' +

                '<p style="font-size:11px;color:var(--mute);margin-top:14px">' +
                    'YOUR VOICE. YOUR ACCOUNT. WELCOME TO THE COMMUNITY.' +
                '</p>' +

            '</form>'
        );
    },

    // ----------------------------------------------------------
    // Profiles
    // ----------------------------------------------------------
      profile: function () {
        return `
            <section class="page profile-page">
                <div class="profile-heading">
                    <span class="note">ACCOUNT SETTINGS</span>
                    <h1>YOUR AVATAR</h1>
                    <p>Choose a picture to represent yourself in the ADO community.</p>
                </div>

                <div class="profile-panel">
                    <div class="profile-avatar" id="profileAvatar">
                        <span>?</span>
                    </div>

                    <div class="profile-actions">
                        <label for="avatarInput" class="profile-upload">
                            CHANGE AVATAR
                        </label>

                        <input
                            type="file"
                            id="avatarInput"
                            accept="image/jpeg,image/png,image/webp"
                            hidden
                        >

                        <button type="button" id="removeAvatar" class="profile-remove">
                            REMOVE
                        </button>
                    </div>

                    <p class="note">JPG, PNG or WEBP · Maximum 2MB</p>
                    <p id="profileMessage" class="note"></p>
                </div>
            </section>
        `;
    },

    settings: function () {
      return `
          <section class="page settings-page">
              <div class="settings-heading">
                  <span class="note">MAKE IT YOURS</span>
                  <h1 class="d">PERSONAL SETTINGS</h1>
                  <p>Customize your ADO experience.</p>
              </div>

              <div class="settings-panel">

                  <div class="setting-item">
                      <div>
                          <h3 data-i18n="musicTitle">BACKGROUND MUSIC</h3>
                          <p data-i18n="musicDesc">
                              Enable or disable background music.
                          </p>
                      </div>

                      <label class="setting-switch">
                          <input type="checkbox" id="musicToggle">
                          <span class="switch-slider"></span>
                      </label>
                  </div>

                  <div class="setting-item">
                      <div>
                          <h3 data-i18n="languageTitle">LANGUAGE</h3>
                          <p data-i18n="languageDesc">
                              Choose your preferred website language.
                          </p>
                      </div>

                      <select id="languageSelect">
                          <option value="en">English</option>
                          <option value="ja">日本語</option>
                      </select>
                  </div>

              </div>

              <p class="note settings-footer">
                  YOUR EXPERIENCE. YOUR CHOICE.
              </p>
          </section>
      `;
  },
  };

async function loadProfile() {
    try {
        const result = await authRequest("/profile");
        const profile = result.profile;
        const avatar = $("#profileAvatar");

        if (!avatar) return;

        avatar.innerHTML = profile.avatar_url
            ? `<img src="${esc(profile.avatar_url)}" alt="Profile avatar">`
            : "<span>?</span>";

    } catch (error) {
        console.error("Profile loading error:", error);
        toast("Could not load profile.");
    }
}

async function updateNavAvatar() {
    const avatar = $("#navAvatar");
    const section = document.querySelector(".account-section");
    const fallback = $("#navAvatarFallback");

    if (!avatar || !section) return;

    if (!S.user) {
        section.classList.remove("logged-in");
        return;
    }

    try {
        const result = await authRequest("/profile");
        const url = result.profile?.avatar_url;

        section.classList.add("logged-in");

        if (url) {
            avatar.src = url;
            avatar.style.display = "block";

            if (fallback) fallback.style.display = "none";
        } else {
            avatar.style.display = "none";

            if (fallback) {
                fallback.textContent =
                    S.user.name.charAt(0).toUpperCase();
                fallback.style.display = "block";
            }
        }
    } catch (error) {
        console.error("Could not load navigation avatar:", error);
    }
}

document.addEventListener("submit", async function (e) {
    if (e.target.id !== "profileForm") return;

    e.preventDefault();

    const button = $("#saveProfile");
    const message = $("#profileMessage");

    button.disabled = true;
    message.textContent = "SAVING...";

    try {
        const result = await authRequest("/profile/username", {
            username: $("#profileUsername").value.trim()
        });

        message.textContent = result.message;

    } catch (error) {
        message.textContent =
            error.message || "Could not update username.";

    } finally {
        button.disabled = false;
    }
});

document.addEventListener("change", async function (e) {
    if (e.target.id !== "avatarInput") return;

    const file = e.target.files[0];

    if (!file) return;

    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
        toast("Please select a JPG, PNG or WEBP image.");
        e.target.value = "";
        return;
    }

    if (file.size > 2 * 1024 * 1024) {
        toast("Image must be smaller than 2MB.");
        e.target.value = "";
        return;
    }

    const formData = new FormData();
    formData.append("avatar", file);

    try {
        toast("Uploading avatar...");

        const token = document.querySelector(
            'meta[name="csrf-token"]'
        );

        const response = await fetch("/profile/avatar", {
            method: "POST",
            headers: {
                "X-CSRF-TOKEN": token.content,
                "Accept": "application/json",
                "X-Requested-With": "XMLHttpRequest"
            },
            credentials: "same-origin",
            body: formData
        });

        const result = await response.json();

        if (!response.ok) throw result;

        $("#profileAvatar").innerHTML =
            `<img src="${esc(result.avatar_url)}?t=${Date.now()}" alt="Profile avatar">`;

        toast("Avatar updated successfully!");

    } catch (error) {
        console.error("Avatar upload error:", error);
        toast(error.message || "Could not upload avatar.");

    } finally {
        e.target.value = "";
    }
});

document.addEventListener("click", async function (e) {
    if (!e.target.closest("#removeAvatar")) return;

    if (!confirm("Remove your profile picture?")) return;

    try {
        const token = document.querySelector(
            'meta[name="csrf-token"]'
        );

        const response = await fetch("/profile/avatar", {
            method: "DELETE",
            headers: {
                "X-CSRF-TOKEN": token.content,
                "Accept": "application/json",
                "X-Requested-With": "XMLHttpRequest"
            },
            credentials: "same-origin"
        });

        const result = await response.json();

        if (!response.ok) throw result;

        $("#profileAvatar").innerHTML = "<span>?</span>";

        toast("Avatar removed successfully!");

    } catch (error) {
        console.error("Avatar removal error:", error);
        toast("Could not remove avatar.");
    }
});

// ============================================================
// LOAD ARTWORKS FROM SUPABASE
// ============================================================

async function loadArtworks() {
    var gallery = $("#artGallery");

    if (!gallery) return;

    gallery.innerHTML = '<p class="note">Loading artwork...</p>';

    try {
        var result = await db
            .from("artworks")
            .select(`
                *,
                profiles!artworks_profile_uuid_fkey (
                    username,
                    avatar_path
                )
            `)
            .order("created_at", { ascending: false });

        if (result.error) throw result.error;

        var artworks = result.data;

        if (!artworks || artworks.length === 0) {
            gallery.innerHTML =
                '<p class="note">No artwork yet. Be the first to share!</p>';
            return;
        }

        gallery.innerHTML = artworks.map(function (art) {
            var image = db.storage
                .from("artwork-images")
                .getPublicUrl(art.image_path).data.publicUrl;

            var profile = art.profiles;
            var avatarUrl = profile && profile.avatar_path
                ? db.storage
                    .from("profile-images")
                    .getPublicUrl(profile.avatar_path).data.publicUrl
                : null;

            var username = profile
                ? profile.username
                : art.display_name;

            return (
                '<article class="art-card">' +

                    '<img class="artwork-image" src="' + esc(image) +
                    '" alt="' + esc(art.title) + '">' +

                    '<div class="art-info">' +

                        '<h3>' + esc(art.title) + '</h3>' +

                        '<p>' + esc(art.description || "") + '</p>' +

                        '<div class="art-author">' +

                            (avatarUrl
                                ? '<img class="art-author-avatar" src="' +
                                  esc(avatarUrl) + '" alt="">'
                                : '<div class="art-author-avatar art-avatar-placeholder">?</div>'
                            ) +

                            '<span class="note">BY ' +
                            esc(username) +
                            '</span>' +

                        '</div>' +

                    '</div>' +

                '</article>'
            );
        }).join("");
       applyLanguage();

    } catch (error) {
        console.error("Artwork loading error:", error);

        gallery.innerHTML =
          '<p class="note">No artwork yet. Be the first to share!</p>';

        applyLanguage();
        return;
    }
}

// ============================================================
    // LOAD DISCOGRAPHY FROM SUPABASE
    // ============================================================

    async function loadDiscography() {
    try {
        var result = await db
            .from("albums")
            .select(`
                id,
                title,
                release_date,
                cover_path,
                songs (
                    id,
                    title,
                    track_number,
                    source_url
                )
            `)
            .order("release_date", { ascending: true });

        if (result.error) throw result.error;

        albumData = (result.data || []).map(function (album) {

            var songs = album.songs || [];

            songs.sort(function (a, b) {
                return a.track_number - b.track_number;
            });

            return {
                id: album.id,
                title: album.title,
                date: album.release_date,
                cover: album.cover_path,
                songs: songs
            };
        });

        cur = Math.min(cur, Math.max(0, albumData.length - 1));
        song = 0;

        if (albumData.length > 0) {
            songData = albumData[cur].songs;
        }

        console.log("Loaded albums:", albumData);

        discographyLoaded = true;

        render();

    } catch (error) {
        console.error("Discography loading error:", error);
        toast("Could not load discography.");
    }
}
  // ============================================================
  // 7. PAGE RENDERING AND NAVIGATION
  // ============================================================

  function render() {
    var h = (location.hash || "#home").slice(1);

    if (!V[h]) h = "home";

    if (h == "history" && !S.user) {
      after = "history";
      toast("Log in to see your tickets");
      location.hash = "login";
      return;
    }

    if (h == "login" && S.user) {
      location.hash = after || "home";
      return;
    }

    app.style.animation = "none";
    void app.offsetWidth;
    app.style.animation = "";

    app.innerHTML = V[h]();

     if (h === "discography") {
           if (!discographyLoaded) loadDiscography();
           else dsInit();
    }
    

    applyLanguage();

    var musicToggle = $("#musicToggle");

    if (musicToggle) {
        musicToggle.checked = preferences.music;
    }

    updateNavAvatar();

    if (h === "profile" && !S.user) {
        after = "profile";
        toast("Log in to access your profile.");
        location.hash = "login";
        return;
    }

    if (h == "artworks") {
        loadArtworks();
    }

    if (h == "profile") {
        loadProfile();
    }

    scrollTo(0, 0);

    document.querySelectorAll("nav a").forEach(function (a) {
      a.classList.toggle(
        "on",
        a.getAttribute("href") == "#" + h
      );
    });

    $("#authb").textContent = S.user
      ? S.user.name.slice(0, 10).toUpperCase() + " · LOGOUT"
      : "LOGIN";
    
    applyLanguage();

    $("#nav").classList.remove("on");
    $("#burger").classList.remove("on");

    document.querySelectorAll(".rv").forEach(function (x) {
      io.observe(x);
    });

    document.querySelectorAll("[data-n]").forEach(function (el) {
      var n = +el.dataset.n,
        t0 = null;

      (function f(t) {
        t0 = t0 || t;

        var p = Math.min((t - t0) / 1400, 1);

        el.textContent = Math.round(
          n * (1 - Math.pow(1 - p, 3))
        );

        if (p < 1) requestAnimationFrame(f);
      })(performance.now());
    });
  }

  // ============================================================
  // 8. SCROLL REVEAL ANIMATION
  // ============================================================

  var io = new IntersectionObserver(
    function (l) {
      l.forEach(function (x) {
        if (x.isIntersecting) {
          x.target.classList.add("in");
          io.unobserve(x.target);
        }
      });
    },
    {
      threshold: 0.12
    },
  );

  // ============================================================
  // 9. MUSIC PLAYER UI
  // ============================================================

  var dsVel = 0,
    dsRunning = false,
    dsTick = false,
    loadedUrl = "";

  function dsPad(n) {
    return String(n).padStart(2, "0");
  }

  function dsAlbum() {
    return albumData[cur] || null;
  }

  // Blurred/dark album cover behind the whole stage
  function dsSetBackground() {
    var st = $("#dsStage"),
      a = dsAlbum();

    if (!st || !a) return;

    var c = getAlbumCover(a),
      label = $("#dsLabel");

    if (label && c) label.src = c;

    st.style.backgroundImage = c
      ? 'linear-gradient(to top, rgba(10,9,20,.92), rgba(10,9,20,.2)), url("' +
        c.replace(/"/g, "%22") + '")'
      : "";
  }

  // Build the song list (optionally filtered by the search box)
  function dsBuildList() {
    var list = $("#dsList"),
      a = dsAlbum();

    if (!list || !a) return;

    var box = $("#dsSearch"),
      q = (box ? box.value : "").trim().toLowerCase(),
      cover = getAlbumCover(a),
      shown = 0;

    list.innerHTML = "";
    list.scrollTop = 0;

    a.songs.forEach(function (s, i) {
      if (q && s.title.toLowerCase().indexOf(q) === -1) return;

      shown++;

      var item = document.createElement("button");

      item.type = "button";
      item.className = "ds-item" + (i === song ? " selected" : "");
      item.dataset.a = "sg";
      item.dataset.v = i;

      if (cover) {
        item.style.backgroundImage = 'url("' + cover.replace(/"/g, "%22") + '")';
        item.style.backgroundPosition = "center " + ((i * 37) % 100) + "%";
      }

      var info = document.createElement("span"),
        title = document.createElement("span"),
        sub = document.createElement("span");

      info.className = "ds-info";
      title.className = "ds-title";
      sub.className = "ds-sub";

      title.textContent = s.title;
      sub.textContent = dsPad(i + 1) + " · " + a.title;

      info.append(title, sub);
      item.appendChild(info);
      list.appendChild(item);
    });

    if (!shown) {
      list.innerHTML = '<p class="ds-empty">No songs found.</p>';
    }

    requestAnimationFrame(function () {
      dsLayout();

      var sel = list.querySelector(".ds-item.selected");

      if (sel && !q) dsCenter(sel, false);
    });
  }

  // Keep the first/last item able to reach the vertical center
  function dsLayout() {
    var list = $("#dsList");

    if (!list) return;

    var first = list.querySelector(".ds-item"),
      h = first ? first.offsetHeight : 75,
      pad = Math.max(0, (list.clientHeight - h) / 2);

    list.style.paddingTop = pad + "px";
    list.style.paddingBottom = pad + "px";

    dsPositions();
  }

  // The curve: items slide right the farther they are from the center,
  // and the selected item pops out to the left.
  function dsPositions() {
    var list = $("#dsList");

    if (!list) return;

    var rect = list.getBoundingClientRect(),
      center = rect.top + rect.height / 2,
      range = rect.height / 2;

    list.querySelectorAll(".ds-item").forEach(function (item) {
      var r = item.getBoundingClientRect(),
        mid = r.top + r.height / 2,
        progress = Math.min(Math.abs(mid - center) / range, 1),
        offset = 60 * Math.pow(progress, 2),
        selected = item.classList.contains("selected"),
        bonus = selected ? 30 : -30;

      item.style.zIndex = Math.round(((mid - rect.top) / rect.height) * 100);
      item.style.transform = "translateX(" + (offset - 30 - bonus) + "px)";
    });
  }

  // Smoothly scroll an item to the middle of the list
  function dsCenter(item, animate) {
    var list = $("#dsList");

    if (!list || !item) return;

    var lr = list.getBoundingClientRect(),
      ir = item.getBoundingClientRect(),
      target =
        list.scrollTop + (ir.top - lr.top) - list.clientHeight / 2 + item.offsetHeight / 2;

    if (!animate) {
      list.scrollTop = target;
      dsPositions();
      return;
    }

    var start = list.scrollTop,
      dist = target - start,
      t0 = null;

    (function step(t) {
      t0 = t0 || t;

      var p = Math.min((t - t0) / 350, 1);

      list.scrollTop = start + dist * (1 - Math.pow(1 - p, 3));
      dsPositions();

      if (p < 1) requestAnimationFrame(step);
    })(performance.now());
  }

  // Wheel momentum scrolling
  function dsMomentum() {
    var list = $("#dsList");

    if (!list || Math.abs(dsVel) < 0.1) {
      dsVel = 0;
      dsRunning = false;
      return;
    }

    list.scrollTop += dsVel;
    dsVel *= 0.88;
    dsPositions();

    requestAnimationFrame(dsMomentum);
  }

  function dsUpdateDetails() {
    var a = dsAlbum(),
      s = songData[song],
      t = $("#dsTitle");

    if (!t || !a) return;

    t.textContent = s ? s.title : "Select a song";
    $("#dsMeta").textContent = a.title + (a.date ? " · " + a.date : "");
    $("#dsCount").textContent = dsPad(song + 1) + " / " + dsPad(songData.length);
    $("#pp").textContent = playing ? "⏸" : "▶";
    $("#dsEq").classList.toggle("go", playing);

    var rec = $("#dsRecord"),
      arm = $("#dsArm");

    if (rec) rec.classList.toggle("playing", playing);
    if (arm) arm.classList.toggle("on", playing);
  }

  function dsMarkSelected() {
    document.querySelectorAll(".ds-item").forEach(function (item) {
      item.classList.toggle("selected", +item.dataset.v === song);
    });

    dsPositions();
  }

  // Load / play / pause the current song
  async function sync() {
    var cs = songData[song];

    dsUpdateDetails();

    if (!cs) return;

    var url = db.storage
      .from("music-files")
      .getPublicUrl(cs.source_url).data.publicUrl;

    if (loadedUrl !== url) {
      loadedUrl = url;
      albumAudio.src = url;

      var bar = $("#dsProgress i");
      if (bar) bar.style.width = "0";
    }

    if (playing) {
      try {
        await albumAudio.play();
      } catch (error) {
        playing = false;
        dsUpdateDetails();
        console.error("Audio playback error:", error);
        toast("Could not play this song.");
      }
    } else {
      albumAudio.pause();
    }
  }

  // Select a song without re-rendering the page
  function dsSelect(i, play) {
    var a = dsAlbum();

    if (!a || !a.songs.length) return;

    songData = a.songs;
    song = (i + songData.length) % songData.length;

    if (play !== undefined) playing = play;

    dsMarkSelected();

    var sel = document.querySelector(".ds-item.selected");

    if (sel) dsCenter(sel, true);

    sync();
  }

  function dsFlash(i) {
    var item = document.querySelector('.ds-item[data-v="' + i + '"]');

    if (!item) return;

    item.classList.remove("flash");
    void item.offsetWidth;
    item.classList.add("flash");
  }

  // Switch album without re-rendering the page
  function dsChangeAlbum(i) {
    cur = i;
    song = 0;
    playing = false;
    songData = albumData[cur].songs;

    albumAudio.pause();

    document.querySelectorAll(".alb").forEach(function (b, n) {
      b.classList.toggle("on", n === cur);
    });

    var box = $("#dsSearch");
    if (box) box.value = "";

    dsSetBackground();
    dsBuildList();
    sync();
  }

  // Called after the discography page is rendered
  function dsInit() {
    var list = $("#dsList");

    if (!list || !albumData.length) return;

    songData = albumData[cur].songs;

    dsSetBackground();
    dsBuildList();
    dsUpdateDetails();

    list.addEventListener(
      "wheel",
      function (e) {
        e.preventDefault();

        dsVel += e.deltaY * 0.1;

        if (!dsRunning) {
          dsRunning = true;
          requestAnimationFrame(dsMomentum);
        }
      },
      { passive: false }
    );

    // touch / scrollbar / keyboard scrolling
    list.addEventListener("scroll", function () {
      if (dsTick) return;

      dsTick = true;

      requestAnimationFrame(function () {
        dsTick = false;
        dsPositions();
      });
    });
  }

  // ---- one-time global listeners ----

  albumAudio.addEventListener("ended", function () {
    if (!songData.length) return;

    dsSelect(song + 1, true);
  });

  albumAudio.addEventListener("timeupdate", function () {
    var bar = $("#dsProgress i");

    if (bar && albumAudio.duration) {
      bar.style.width = (albumAudio.currentTime / albumAudio.duration) * 100 + "%";
    }
  });

  // search box
  document.addEventListener("input", function (e) {
    if (e.target.id === "dsSearch") dsBuildList();
  });

  // click the progress bar to seek
  document.addEventListener("click", function (e) {
    var bar = e.target.closest("#dsProgress");

    if (!bar || !albumAudio.duration) return;

    var r = bar.getBoundingClientRect();

    albumAudio.currentTime = ((e.clientX - r.left) / r.width) * albumAudio.duration;
  });

  addEventListener("resize", dsLayout);

  // ============================================================
  // 10. TICKET BOOKING PANEL
  // ============================================================
  
function panel() {
    var s = SH.filter(function (x) {
        return x.id == sel.show;
    })[0];

    var p = TR[sel.tier][1] * sel.qty;

    ov.innerHTML =
        '<div class="pan"><p class="note">' +
        s.d +
        '</p><h3 class="d" style="font-size:28px;margin-bottom:12px">' +
        s.c.toUpperCase() +
        '</h3>' +

        TR.map(function (t, i) {
            return (
                '<button class="opt' +
                (i == sel.tier ? " on" : "") +
                '" data-a="tr" data-v="' +
                i +
                '"><span>' +
                t[0] +
                '</span><span>' +
                yen(t[1]) +
                '</span></button>'
            );
        }).join("") +

        '<div class="qty">' +
        '<button data-a="q" data-v="-1">−</button>' +
        '<b>' + sel.qty + '</b>' +
        '<button data-a="q" data-v="1">+</button>' +
        '<span style="color:var(--mute);font-size:12px">max 4</span>' +
        '</div>' +

        '<div class="tot"><span>TOTAL</span><span>' +
        yen(p) +
        '</span></div>' +

        '<button class="btn" style="width:100%" data-a="co">' +
        (S.user ? "CHECKOUT" : "LOG IN TO CHECKOUT") +
        '</button>' +

        '<button class="lnk" data-a="cl" style="display:block;margin:14px auto 0">close</button>' +
        '</div>';

    applyLanguage();
}

// ============================================================
// PERSONAL SETTINGS
// ============================================================

var preferences = {
    music: localStorage.getItem("ado_music") === "true",
    language: localStorage.getItem("ado_language") || "en"
};

var translations = {
    en: {
        home: "HOME",
        biography: "BIOGRAPHY",
        discography: "DISCOGRAPHY",
        artworks: "ARTWORKS",
        tickets: "TICKETS",
        history: "MY TICKETS",
        profile: "PROFILE",
        settings: "SETTINGS",
        musicTitle: "BACKGROUND MUSIC",
        musicDesc: "Enable or disable background music.",
        languageTitle: "LANGUAGE",
        languageDesc: "Choose your preferred website language.",
    },

    ja: {
        home: "ホーム",
        biography: "プロフィール",
        discography: "ディスコグラフィー",
        artworks: "アートワーク",
        tickets: "チケット",
        history: "マイチケット",
        profile: "プロフィール",
        settings: "設定",
        musicTitle: "バックグラウンドミュージック",
        musicDesc: "バックグラウンドミュージックのオン・オフを切り替えます。",
        languageTitle: "言語",
        languageDesc: "ウェブサイトの表示言語を選択してください。",
    }
};

// English text -> Japanese text
var pageTranslations = {
    ja: {
        // HOME
        "FACE NOT FOUND. VOICE FOUND.": "顔は見つからない。声は見つかる。",
        "GET TICKETS": "チケットを購入",
        "PLAY THE DISC": "ディスクを再生",
        "years old at her debut with “Usseewa”": "「うっせぇわ」でデビューした当時の年齢",
        "shows on the 2025 Hibana world tour": "2025年の「Hibana」ワールドツアーの公演数",
        "thousand fans reached on that tour (approx.)": "同ツアーで到達したファン数（約）",
        "BIOGRAPHY": "プロフィール",
        "From Niconico covers to stadiums.": "ニコニコ動画の歌ってみたからスタジアムへ。",
        "DISCOGRAPHY": "ディスコグラフィー",
        "Drop the needle. Spin the disc.": "針を落として、ディスクを回そう。",
        "TICKETS": "チケット",
        
        // BIOGRAPHY
        'Ado has kept her face hidden since day one. Visuals are illustrations, silhouettes and backlight; the voice does the rest.': 'Adoはデビュー当初から素顔を公開していません。イラスト、シルエット、逆光で表現され、歌声がすべてを伝えます。',
        "who is she?": "彼女は誰？",
        "Ado has kept her face hidden since day one.": "Adoはデビュー当初から素顔を公開していません。",
        "Visuals are illustrations, silhouettes and backlight;": "イラスト、シルエット、逆光で表現されています。",
        "the voice does the rest.": "そして、歌声がすべてを伝えます。",
        "Born on October 24 in Tokyo, Japan.": "2002年10月24日、日本の東京で生まれる。",
        "Starts singing as an utaite on Niconico, uploading a cover of “Kimi no Taion”.": "ニコニコ動画で歌い手として活動を開始。「君の体温」の歌ってみたを投稿。",
        "Debuts on October 23 with the single “Usseewa”, written by Vocaloid producer Syudou. She was 17.": "10月23日、ボカロPのsyudouが作詞・作曲した「うっせぇわ」でデビュー。当時17歳。",
        "“Usseewa” reaches number one on the Billboard Japan Hot 100 in March.": "3月、「うっせぇわ」がBillboard Japan Hot 100で1位を獲得。",
        "First album Kyōgen arrives in January. She becomes the singing voice of Uta in One Piece Film: Red; Uta’s Songs follows in August.": "1月に初アルバム『狂言』をリリース。『ONE PIECE FILM RED』でウタの歌唱を担当し、8月に『ウタの歌 ONE PIECE FILM RED』をリリース。",
        "First world tour “Wish”, a two-day show at Japan National Stadium (a first for a female solo artist), and the album Zanmu in July.": "初のワールドツアー「Wish」を開催。女性ソロアーティストとして初めて国立競技場で2日間公演を行い、7月にアルバム『残夢』をリリース。",
        "Hibana world tour: 34 shows across five continents. The best-of album Ado’s Best Adobum lands in April.": "「Hibana」ワールドツアーで5大陸34公演を開催。4月にベストアルバム『Adoのベストアドバム』をリリース。",
        "Formed and debuted the retro-horror Phantom Siita idol group in late July.": "7月下旬にレトロホラー系アイドルグループ「Phantom Siita」を結成・デビュー。",
        'Kicked off the year by debuting in THE FIRST TAKE with a one-shot performance of "Usseewa" followed by "AiAiA" in March.': '年初に「THE FIRST TAKE」で「うっせぇわ」をワンショットパフォーマンスで披露し、3月には「アイアイエー」を披露してデビュー。',
        'Released music video for "Vivarium" featuring her first live-action appearance and partial face silhouette, after years of anonymity.': '長年の匿名性の後、初の実写出演と部分的な顔のシルエットをフィーチャーした「Vivarium」のミュージックビデオを公開。',
        'Crossed into mainstream gaming headline by voicing Keiko Shirai in the game Stranger Than Heaven and performing the theme song in May 2026.': '2026年5月、ゲーム「Stranger Than Heaven」で白井恵子の声を担当し、テーマソングを披露することで、主流のゲーム界に進出。',
        'Her avatar, Chando, performed four virtual concerts inside Sols RNG from Roblox in November 2026.': '2026年11月、彼女のアバター「Chando」がRobloxのSols RNG内で4回のバーチャルコンサートを開催。',
        "THE VOICE BEHIND THE MASK": "マスクの向こうの声。",
        
        // DISCOGRAPHY
        "press play": "再生ボタンを押してください",
        "now playing: ": "再生中：",
        "ADO · ALBUM": "ADO · アルバム",
        'PRESS PLAY. FEEL EVERYTHING.': '再生ボタンを押して、すべてを感じてください。',
        "SELECT AN ALBUM": "アルバムを選択してください",
        'search songs...': '曲を検索...',

        // ARTWORKS
        "community creations": "コミュニティの作品",
        "ARTWORK GALLERY": "アートワークギャラリー",
        "A COLLECTION OF ARTWORKS FROM THE COMMUNITY.": "コミュニティから集まったアートワーク。",
        "+ SUBMIT ARTWORK": "+ 作品を投稿",
        "Loading artwork...": "作品を読み込み中...",
        "SUBMIT ARTWORK": "作品を投稿",
        "SHARE YOUR CREATION WITH THE COMMUNITY.": "あなたの作品をコミュニティと共有しましょう。",
        "DISPLAY NAME": "表示名",
        "ARTWORK TITLE": "作品タイトル",
        "DESCRIPTION": "説明",
        "IMAGE": "画像",
        "UPLOAD ARTWORK": "作品をアップロード",
        "Your name": "あなたの名前",
        "Artwork title": "作品のタイトル",
        "Tell us about your artwork": "作品について説明してください",
        "No artwork yet. Be the first to share!": "まだ作品はありません。最初に投稿してみましょう！",
        "Could not load artwork. Please try again.": "作品を読み込めませんでした。もう一度お試しください。",

        // TICKETS
        "sample dates": "日程例",
        "CONCERT TICKETS": "コンサートチケット",
        "SAMPLE": "サンプル",
        'Sample Arena · Voice Without A Face · from ¥12,000': 'サンプルアリーナ · 顔のない声 · ¥12,000から',
        'Sample Hall · Voice Without A Face · from ¥12,000': 'サンプルホール · 顔のない声 · ¥12,000から',
        'Sample Theater · Voice Without A Face · from ¥12,000': 'サンプルシアター · 顔のない声 · ¥12,000から',

        // TICKET HISTORY
        "your stubs": "あなたのチケット",
        "MY TICKETS": "マイチケット",
        "nothing here. yet.": "まだ何もありません。",
        "FIND A SHOW": "公演を探す",
        "CANCELLED": "キャンセル済み",
        "CONFIRMED": "予約確定",
        "Cancel this order?": "この予約をキャンセルしますか？",
        "yes": "はい",
        "no": "いいえ",
        "cancel order": "予約をキャンセル",
        "Order ": "注文番号 ",
        " · booked ": " · 予約日 ",

        // LOGIN
        "welcome back, or not": "おかえりなさい",
        "ACCOUNT": "アカウント",
        "LOGIN": "ログイン",
        "LOGOUT": "ログアウト",
        "REGISTER": "新規登録",
        "NAME": "名前",
        "EMAIL": "メールアドレス",
        "PASSWORD": "パスワード",
        "CONFIRM PASSWORD": "パスワードを確認",
        "SHOW": "表示",
        "CREATE ACCOUNT": "アカウントを作成",
        "ENTER": "ログイン",
        "YOUR VOICE. YOUR ACCOUNT. WELCOME TO THE COMMUNITY.": "あなたの声、あなたのアカウント。コミュニティへようこそ。",

        // PROFILE
        "ACCOUNT SETTINGS": "アカウント設定",
        "YOUR AVATAR": "あなたのアバター",
        "Choose a picture to represent yourself in the ADO community.": "ADOコミュニティで使用するプロフィール画像を選択してください。",
        "CHANGE AVATAR": "アバターを変更",
        "REMOVE": "削除",
        "JPG, PNG or WEBP · Maximum 2MB": "JPG、PNG、WEBP · 最大2MB",

        // SETTINGS
        "MAKE IT YOURS": "自分好みに設定",
        "PERSONAL SETTINGS": "個人設定",
        "Customize your ADO experience.": "ADOのウェブサイトを自分好みにカスタマイズしましょう。",
        "YOUR EXPERIENCE. YOUR CHOICE.": "あなたの体験、あなたの選択。",

        // BOOKING PANEL
        "TOTAL": "合計",
        "CHECKOUT": "購入手続き",
        "LOG IN TO CHECKOUT": "ログインして購入",
        "close": "閉じる",
        "max 4": "最大4枚",

        // COMMON
        "Title": "タイトル",
        "Description": "説明",
        "Upload": "アップロード",
        "Cancel": "キャンセル",
        "Save": "保存",
        "Remove": "削除",
        "Edit Profile": "プロフィールを編集",
        "Change Avatar": "アバターを変更",
        "Remove Avatar": "アバターを削除",
        "Email": "メールアドレス",
        "Password": "パスワード",
        "Username": "ユーザー名",
        "Name": "名前",
        "My Tickets": "マイチケット",
        "Buy Ticket": "チケットを購入",
        "Coming Soon": "近日公開",
        "Read More": "続きを読む",
        "Back": "戻る",
        "Search": "検索",

        //FOOTER
        "© 2026 ADO Fan Website. All Rights Reserved.": "© 2026 ADO ファンサイト。無断転載を禁じます。",
        "This is an unofficial fan-made website and is not affiliated with Ado, her management, or her record label.": "このウェブサイトは非公式のファンサイトであり、Ado本人、所属事務所、レコード会社とは関係ありません。",
        "All artist names, music, images, and related trademarks belong to their respective owners.": "アーティスト名、音楽、画像、および関連する商標の権利は、それぞれの所有者に帰属します。"
    }
};

function translate(key) {
    if (preferences.language === "en") return key;
    return pageTranslations.ja[key] || translations.ja[key] || key;
}

// Keep the original text of each rendered text node.

var originalTextNodes = new WeakMap();

function translatePageText() {
    if (!document.body) return;

    var walker = document.createTreeWalker(
        document.body,
        NodeFilter.SHOW_TEXT
    );

    var nodes = [];

    while (walker.nextNode()) {
        nodes.push(walker.currentNode);
    }

    nodes.forEach(function (node) {
        var parent = node.parentElement;

        if (!parent || parent.closest("script, style, textarea, [data-i18n]")) {
            return;
        }

        if (!originalTextNodes.has(node)) {
            originalTextNodes.set(node, node.nodeValue);
        }

        var rawOriginal = originalTextNodes.get(node);
        var original = rawOriginal.trim().replace(/\s+/g, " ");

        if (!original) return;

        var translated = translate(original);

        if (preferences.language === "ja" && translated !== original) {
            node.nodeValue = rawOriginal.replace(
                rawOriginal.trim(),
                translated
            );
        } else {
            node.nodeValue = rawOriginal;
        }
    });

    // Translate placeholders and accessible labels.
    document.querySelectorAll("[placeholder], [title], [aria-label]").forEach(function (el) {
        ["placeholder", "title", "aria-label"].forEach(function (attribute) {
            if (!el.hasAttribute(attribute)) return;

            var original = el.getAttribute("data-original-" + attribute);

            if (original === null) {
                original = el.getAttribute(attribute);
                el.setAttribute("data-original-" + attribute, original);
            }

            el.setAttribute(
                attribute,
                preferences.language === "ja" ? translate(original) : original
            );
        });
    });
}

    // Translate placeholders and accessible labels.
    document.querySelectorAll("[placeholder], [title], [aria-label]").forEach(function (el) {
        ["placeholder", "title", "aria-label"].forEach(function (attribute) {
            if (!el.hasAttribute(attribute)) return;

            var original = el.getAttribute("data-original-" + attribute);

            if (original === null) {
                original = el.getAttribute(attribute);
                el.setAttribute("data-original-" + attribute, original);
            }

            el.setAttribute(
                attribute,
                preferences.language === "ja" ? translate(original) : original
            );
        });
    });

function applyLanguage() {
    var language = preferences.language;

    document.querySelectorAll("[data-i18n]").forEach(function (element) {
        var key = element.dataset.i18n;
        element.textContent = language === "ja"
            ? (translations.ja[key] || key)
            : (translations.en[key] || key);
    });

    translatePageText();

    var selector = $("#languageSelect");

    if (selector) {
        selector.value = language;
    }
}

function changeLanguage(language) {
    if (!translations[language]) return;

    preferences.language = language;
    localStorage.setItem("ado_language", language);

    render();
    applyLanguage();
}

function setBackgroundMusic(enabled) {
    preferences.music = enabled;
    localStorage.setItem("ado_music", enabled);

    var audio = $("#bgMusic");

    if (!audio) return;

    if (!enabled) {
        audio.pause();
        return;
    }

    if (!audio.hasAttribute("src") || !audio.getAttribute("src")) {
        toast("Music preference saved. Audio file not added yet.");
        return;
    }

    audio.play().catch(function (error) {
        console.log("Music playback requires user interaction:", error);
    });
}

  // ============================================================
  // 11. USER ACTIONS
  // These functions are called by buttons using data-a attributes.
  // ============================================================

  var A = {
    // AUTHENTICATION: login page / logout
    
  auth: async function () {
      if (S.user) {
          try {
              await authRequest("/auth/logout", {});

              S.user = null;
              after = "home";

              toast("Logged out successfully!");

              if (location.hash !== "#home") {
                  location.hash = "home";
              } else {
                  render();
              }

          } catch (error) {
              console.error("Logout error:", error);
              toast(error.message || "Could not log out.");
          }

      } else {
          after = "home";

          if (location.hash !== "#login") {
              location.hash = "login";
          } else {
              render();
          }
      }
  },

    tab: function (v) {
      mode = v;
      render();
    },

    eye: function () {
      var p = $("#fp");

      p.type = p.type == "password" ? "text" : "password";
    },

    al: function (v) {
        dsChangeAlbum(+v);
    },

    sg: function (v) {
        v = +v;

        dsFlash(v);

        if (v === song) {
            // clicking the selected song toggles play / pause
            playing = !playing;
            sync();
        } else {
            dsSelect(v, true);
        }
    },

    nx: function () {
        dsSelect(song + 1);
    },

    pv: function () {
        dsSelect(song - 1);
    },

    pp: function () {
        playing = !playing;
        sync();
    },

    buy: function (v) {
      sel = {
        show: v,
        tier: 0,
        qty: 1
      };

      panel();

      ov.classList.add("on");
    },

    tr: function (v) {
      sel.tier = +v;
      panel();
    },

    q: function (v) {
      sel.qty = Math.max(
        1,
        Math.min(4, sel.qty + +v)
      );

      panel();
    },

    cl: function () {
      ov.classList.remove("on");
    },

    co: function () {
      if (!S.user) {
        ov.classList.remove("on");

        after = "tickets";

        toast("Log in first");

        location.hash = "login";

        return;
      }

      var id =
        "AD" +
        Math.random().toString(36).slice(2, 8).toUpperCase();

      S.orders.unshift({
        id: id,
        e: S.user.email,
        s: sel.show,
        t: sel.tier,
        q: sel.qty,
        p: TR[sel.tier][1] * sel.qty,
        at: new Date().toISOString().slice(0, 10),
      });

      save();

      ov.classList.remove("on");

      toast("Booked! " + id);

      location.hash = "history";
    },

    // TICKETS: show cancellation confirmation
    cx: function (v) {
      S.orders.forEach(function (o) {
        if (o.id == v) o.c = 1;
      });

      render();
    },

    // TICKETS: keep the order
    cn: function (v) {
      S.orders.forEach(function (o) {
        if (o.id == v) o.c = 0;
      });

      render();
    },

    // TICKETS: confirm cancellation
    cy: function (v) {
      S.orders.forEach(function (o) {
        if (o.id == v) o.x = 1;
      });

      save();

      render();

      toast("Order cancelled");
    },

  };

// ============================================================
// ARTWORK UPLOAD
// ============================================================

document.addEventListener("submit", async function (e) {
    if (e.target.id !== "artworkForm") return;

    e.preventDefault();

    var name = $("#artName").value.trim();
    var title = $("#artTitle").value.trim();
    var description = $("#artDescription").value.trim();
    var file = $("#artImage").files[0];
    var error = $("#artError");
    var button = $("#artSubmit");

    error.textContent = "";

    if (!name || !title || !file) {
        error.textContent = "Please complete all required fields.";
        return;
    }

    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
        error.textContent = "Only JPG, PNG, and WebP images are allowed.";
        return;
    }

    if (file.size > 5 * 1024 * 1024) {
        error.textContent = "Image must be smaller than 5 MB.";
        return;
    }

    button.disabled = true;
    button.textContent = "UPLOADING...";

    try {
        var extension = file.name.split(".").pop().toLowerCase();
        var filePath = crypto.randomUUID() + "." + extension;

        // Upload image to Supabase Storage
        var upload = await db.storage
            .from("artwork-images")
            .upload(filePath, file, {
                contentType: file.type,
                upsert: false
            });

        if (upload.error) throw upload.error;

        // Save artwork information in the database
        var insert = await db
            .from("artworks")
            .insert({
                display_name: name,
                title: title,
                description: description,
                image_path: filePath,
                profile_uuid: S.user.profile_uuid
            });

        if (insert.error) throw insert.error;

        toast("Artwork uploaded successfully!");
        e.target.reset();
        $("#artModal").classList.remove("active");
        await loadArtworks();
        
    } catch (error) {
        console.error("Artwork upload error:", error);

        error = error.message || "Something went wrong.";
        $("#artError").textContent = error;

    } finally {
        button.disabled = false;
        button.textContent = "UPLOAD ARTWORK";
    }
});

  // ============================================================
  // 12. EVENT LISTENERS
  // ============================================================

  // Global click handling for buttons with data-a attributes.
  document.addEventListener("click", function (e) {

    if (e.target.closest("#openArtworkForm")) {
      $("#artModal").classList.add("active");
    }

    if (e.target.closest("#closeArtworkForm")) {
        $("#artModal").classList.remove("active");
    }

    if (e.target.id === "artModal") {
        $("#artModal").classList.remove("active");
    }

    if (e.target == ov) {
      ov.classList.remove("on");
      return;
    }

    var t = e.target.closest("[data-a]");

    if (t && A[t.dataset.a]) {
      A[t.dataset.a](t.dataset.v);
    }

  });

  // Background music toggle
  document.addEventListener("change", function (e) {
      if (e.target.id === "musicToggle") {
          setBackgroundMusic(e.target.checked);
      }

      if (e.target.id === "languageSelect") {
          changeLanguage(e.target.value);
      }
  });

  // Login and registration form submission.
  document.addEventListener("submit", async function (e) {
      if (e.target.id !== "af") return;

      e.preventDefault();

      var em = $("#fe").value.trim();
      var pw = $("#fp").value;
      var er = $("#er");
      var r = mode === "register";
      var nm = r ? $("#fn").value.trim() : "";

      er.textContent = "";

      if (r && !nm) {
          er.textContent = "Please enter your name.";
          return;
      }

      if (!em || !pw) {
          er.textContent = "Please complete all fields.";
          return;
      }

      if (r && pw !== $("#fc").value) {
          er.textContent = "Passwords do not match.";
          return;
      }

      var button = e.target.querySelector('button[type="submit"]');

      button.disabled = true;
      button.textContent = r ? "CREATING ACCOUNT..." : "LOGGING IN...";

      try {
          var result;

          if (r) {
              result = await authRequest("/auth/register", {
                  name: nm,
                  email: em,
                  password: pw,
                  password_confirmation: $("#fc").value
              });
          } else {
              result = await authRequest("/auth/login", {
                  email: em,
                  password: pw
              });
          }

          S.user = result.user;

          updateNavAvatar();

          toast(
              r
                  ? "Account created successfully!"
                  : "Welcome back, " + S.user.name
          );

          var destination = after || "home";

          if (location.hash !== "#" + destination) {
              location.hash = destination;
          } else {
              render();
          }

      } catch (error) {
          console.error("Authentication error:", error);

          if (error.errors) {
              var messages = Object.values(error.errors).flat();
              er.textContent = messages.join(" ");
          } else {
              er.textContent = error.message || "Something went wrong.";
          }

      } finally {
          button.disabled = false;
          button.textContent = r ? "CREATE ACCOUNT" : "ENTER";
      }
  });

  // Mobile navigation menu.
  $("#burger").onclick = function () {
    this.classList.toggle("on");
    $("#nav").classList.toggle("on");
  };

  // Spotlight follows the mouse pointer.
  addEventListener("pointermove", function (e) {
    var s = $("#spot").style;

    s.setProperty("--x", e.clientX + "px");
    s.setProperty("--y", e.clientY + "px");
  });

  // ============================================================
// ANIMATED THORN BACKGROUND
// ============================================================

function initThorns() {
    if (document.querySelector(".thorns")) return;

    var img = new Image();

    img.onload = function () {
        try {
            var size = 512;
            var c = document.createElement("canvas");
            c.width = c.height = size;

            var ctx = c.getContext("2d", { willReadFrequently: true });

            // Flatten onto white so transparent areas count as "paper".
            ctx.fillStyle = "#fff";
            ctx.fillRect(0, 0, size, size);
            ctx.drawImage(img, 0, 0, size, size);

            var base = ctx.getImageData(0, 0, size, size);

            // Dark pixels become coloured thorns, light pixels become clear.
            var tint = function (r, g, b) {
                var out = ctx.createImageData(size, size);

                for (var i = 0; i < base.data.length; i += 4) {
                    var lum =
                        0.2126 * base.data[i] +
                        0.7152 * base.data[i + 1] +
                        0.0722 * base.data[i + 2];

                    out.data[i] = r;
                    out.data[i + 1] = g;
                    out.data[i + 2] = b;
                    out.data[i + 3] = Math.min(255, (255 - lum) * 1.3);
                }

                ctx.putImageData(out, 0, 0);
                return 'url("' + c.toDataURL("image/png") + '")';
            };

            var rose = tint(211, 184, 193); // --rose
            var blue = tint(145, 193, 231); // --acc

            var wrap = document.createElement("div");
            wrap.setAttribute("aria-hidden", "true");
            wrap.innerHTML =
                '<div class="thorns thorns-far"><div class="drift"></div></div>' +
                '<div class="thorns thorns-near"><div class="drift"></div></div>';

            wrap.querySelector(".thorns-far .drift").style.backgroundImage = rose;
            wrap.querySelector(".thorns-near .drift").style.backgroundImage = blue;

            document.body.prepend(wrap);
        } catch (error) {
            console.error("Thorn background error:", error);
        }
    };

    img.src = "/assets/thorns.png";
}

  // ============================================================
  // 13. APPLICATION STARTUP
  // ============================================================

  addEventListener("hashchange", render);
   initThorns();

  async function initializeApp() {
      try {
          var result = await authRequest("/auth/user");
          S.user = result.user;
      } catch (error) {
          console.error("Session check failed:", error);
          S.user = null;
          updateNavAvatar();
      }

      render();
  }

  initializeApp();

})();
