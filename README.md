# Phoenix

A free home screen for Meta Portal devices: clock, living weather, calendar, radio, timers, seasonal screensavers and your own apps, each with its own moving button.

An independent project. Not connected with, or approved by, Meta.

![The Phoenix home screen on a 10-inch Portal](installer/pictures/home.jpg)

| The New Year screensaver | The Arcade, shown with made-up games |
| --- | --- |
| ![A snowy village under fireworks](installer/pictures/screensaver.jpg) | ![A list of games beside an arcade cabinet](installer/pictures/arcade.jpg) |

> **Early test version.** Use it at your own risk, on a Portal you can live without for an evening.

## Get it

1. Download **Phoenix-Setup.zip** from [Releases](../../releases/latest) and unzip all of it. You need a Windows 10 or 11 computer and a USB-C cable that carries data.
2. Open **Guide.html** and follow "Put Phoenix on".
3. Open **Phoenix Setup**, plug the Portal in and click the first button.

Windows may warn that it doesn't know the program. That's because it isn't signed with a paid certificate. Everything it does is in `installer/`, in plain text, if you want to check.

## Backgrounds

A valley, a riverside city or a harbour village by the sea. Each one follows the real sun, moon, weather and seasons where you are. They can have quiet sounds too, such as waves, birdsong or far-off traffic, if you turn them on.

## What it does to your Portal

- It goes on as an ordinary app. It only becomes the home screen if you choose that, and one click puts the old one back.
- It removes nothing by itself. Phoenix Setup can take Facebook's own apps off if you ask, and put them back.
- It closes each app you opened from it when you leave, so the Portal stays quick. Phoenix Setup can also switch off two parts of the Portal that run all day, if you ask.
- While it is the home screen, the Portal's own screensaver is switched off. It comes back when you go back.
- There is no account, no adverts and no tracking. News headlines, if you turn them on, come straight from the news service you pick. Your name, town and calendar links stay on the Portal.

## Extras, off until you want them

- **Arcade:** plays your own arcade game files through [RetroArch](https://www.retroarch.com), a separate free program. It comes with no games, and we can't help you find any.
- **Jukebox:** plays music from a USB stick.
- **Recipes** and a **Calorie counter**.

## Which Portals

Used on a 10-inch Portal (Android 10). It is made to fit the first Portal+ (Android 9) too, but hasn't been tried there. If you try another, please say how it went in [Issues](../../issues).

## What it asks Android for

| Permission | Why |
| --- | --- |
| Internet | Weather, radio, calendars, websites |
| Running in the background | So the radio or a timer carries on behind another app |
| Camera | Barcodes in the Calorie counter. The Portal asks first |
| Reading storage | So the Arcade can see the game files you add |
| Accessibility | To close an app once you have left it, which Android allows no other way. It looks only at Android's own page for that app while it does so. Phoenix Setup turns it on with the home screen, and can turn it off |
| Changing system settings | So the Arcade can turn the screen for upright games |

It never asks for the microphone.

## Sharing it

Please share the link to this page, not copies of the files, so that people get the newest version and can trust where it came from. The [licence](LICENSE.md) allows use at home for free. It doesn't allow passing on copies, changed versions or any commercial use. The code is here so you can see what it does. If you would like to help, open an issue first.

Parts made by other people are listed in [THIRD-PARTY.txt](THIRD-PARTY.txt). Much of Phoenix was written with the help of AI.

## Say thanks

Phoenix is free, and nothing in it is held back. If you like it, you can [buy KHam a coffee](https://ko-fi.com/khamphoenix).

## For the curious

The screens are web pages in `app/src/main/assets`: open `index.html` in Chrome to look round without a Portal. The Android side is in `app/src/main/java`. Phoenix Setup is in `installer/`.
