# whocodedmore launch video

48 second launch cut. Real product frames from [whocodedmore.com](https://whocodedmore.com), the three-bar CLI, brand stickers (glass / water / fire / code), IBM Plex type, and an original score locked to the edit.

```bash
python3 docs/launch-video/make.py
```

Needs `ffmpeg`, `numpy`, and `Pillow`. Footage is captured live at build time if `/tmp/wcm-launch/raw` is present, otherwise the script uses `docs/media` stills.

Output: `/tmp/wcm-launch/out/whocodedmore-launch.mp4`
