"""Match collections by recording metadata across providers."""

import re
from threading import Lock
from unicodedata import category, normalize

from opencc import OpenCC


_converter = OpenCC('t2s.json')
_conversion_lock = Lock()


def _key(value):
    with _conversion_lock:
        value = _converter.convert(normalize('NFKC', value or ''))
    value = value.casefold().replace('11月', '十一月')
    return ''.join(c for c in value if not c.isspace() and category(c)[0] not in 'PS')


def _artists(value):
    return sorted({_key(name) for name in re.split(r'[&＆、/,，]', value or '')} - {''})


def recording_matcher(title, artist, album):
    """Rank exact matches 2 and album-confirmed performer versions 1."""
    title_key, artist_keys, album_key = _key(title), _artists(artist), _key(album)
    version = re.fullmatch(r'(.+?)\s*\(([^()]+)\)\s*', normalize('NFKC', title))
    base_key = None
    # When the title says whose version it is, a provider can put that credit
    # on the single's album field and leave the track title unqualified.
    if version and len(artist_keys) == 1 and _key(version[2]) == artist_keys[0] + '版':
        base_key = _key(version[1])

    def rank(result):
        if not title_key or not artist_keys or _artists(result['singers']) != artist_keys:
            return 0
        result_title = _key(result['song_name'])
        result_album = _key(result['album'])
        if result_title == title_key and (not album_key or album_key == result_album):
            return 2
        if base_key and result_title == base_key and result_album == title_key and (not album_key or album_key == result_album):
            return 1
        return 0

    return rank
