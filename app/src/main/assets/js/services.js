/* The services offered on the Music, Video and Games screens.
   KNOWN: apps put there by themselves once installed. SITES: websites shown until the real app is installed.
   "art" is a moving picture and a colour. "p" is the app that replaces the website. */
var KNOWN = {
  video: { "com.google.android.youtube": "sweep|F87171", "com.netflix.mediaclient": "spots|F43F5E", "com.amazon.avod.thirdpartyclient": "waves|60A5FA", "com.disney.disneyplus": "aurora|38BDF8", "com.wbd.stream": "aurora|A78BFA", "com.peacocktv.peacockandroid": "rays|FACC15", "com.tubitv": "bounce|C084FC", "tv.pluto.android": "rings|FDE047", "com.plexapp.android": "squares|F5B544", "org.jellyfin.mobile": "aurora|818CF8", "org.videolan.vlc": "scan|FB923C", "tv.twitch.android.app": "blocks|A78BFA", "com.crunchyroll.crunchyroid": "rings|FB923C", "com.cbs.app": "rays|3B82F6", "com.cbs.ca": "rays|3B82F6", "com.bskyb.nowtv.beta": "squares|2DD4BF", "bbc.iplayer.android": "rings|F472B6", "air.ITVMobilePlayer": "bounce|A3E635", "com.channel4.ondemand": "blocks|CBD5E1", "com.mobileiq.demand5": "rays|E879F9", "uk.co.uktv.dave": "waves|FACC15", "tv.stv.android.player": "scan|22D3EE" },
  music: { "com.spotify.music": "wave|4ADE80", "com.amazon.mp3": "notes|22D3EE", "com.google.android.apps.youtube.music": "record|F87171", "com.apple.android.music": "notes|FB7185", "deezer.android.app": "bars|C084FC", "com.aspiro.tidal": "waves|CBD5E1", "com.pandora.android": "record|60A5FA", "tunein.player": "radio|2DD4BF", "com.clearchannel.iheartradio.controller": "radio|F43F5E", "com.soundcloud.android": "wave|FB923C", "com.bbc.sounds": "bars|FB923C" },
  games: { "com.retroarch": "grid|FF2E97", "com.retroarch.aarch64": "grid|FF2E97" }
};
/* Only websites that are known to play on a Portal. The rest need their real app. */
var SITES = {
  video: [{ u: "https://www.youtube.com/", n: "YouTube", art: "sweep|F87171", p: ["com.google.android.youtube"] }],
  music: [{ u: "https://music.youtube.com/", n: "YouTube Music", art: "record|F87171", p: ["com.google.android.apps.youtube.music"] }],
  games: []
};
/* Named on the "Get more apps" page. These already have a picture waiting, and go to the right screen by themselves. */
var READY = {
  video: ["Netflix", "Prime Video", "Disney+", "HBO Max", "Paramount+", "Plex", "Jellyfin", "VLC", "Twitch", "Crunchyroll", "Tubi", "Pluto TV"],
  music: ["Spotify", "Amazon Music", "Apple Music", "Deezer", "TIDAL", "SoundCloud", "TuneIn"],
  games: ["RetroArch"],
  here: { GB: { video: ["BBC iPlayer", "ITVX", "Channel 4", "5", "U", "STV Player", "NOW"], music: ["BBC Sounds"] }, US: { video: ["Peacock"], music: ["Pandora", "iHeart"] } }
};
