import json
import unittest
from types import SimpleNamespace
from unittest.mock import patch

import app as server
from track_match import recording_matcher


class CollectionMatchingTest(unittest.TestCase):
    def setUp(self):
        self.rank = recording_matcher('慌啥子嘛（赵本山版）', '赵本山', '慌啥子嘛 (赵本山版)')

    def candidate(self, title, artist='赵本山', album='慌啥子嘛 (赵本山版)'):
        return {'song_name': title, 'singers': artist, 'album': album}

    def test_exact_and_album_confirmed_versions(self):
        self.assertEqual(self.rank(self.candidate('慌啥子嘛 (赵本山版)')), 2)
        self.assertEqual(self.rank(self.candidate('慌啥子嘛（趙本山版）', '趙本山', '慌啥子嘛 (趙本山版)')), 2)
        self.assertEqual(self.rank(self.candidate('慌啥子嘛')), 1)

    def test_different_recordings_are_rejected(self):
        for title in ('慌啥子嘛(伴奏)', '慌啥子嘛(合唱版)', '慌啥子嘛(Live)', '慌啥子嘛(DJ版)'):
            with self.subTest(title=title):
                self.assertEqual(self.rank(self.candidate(title)), 0)
        self.assertEqual(self.rank(self.candidate('慌啥子嘛', '赵本山&赵大牛&球球')), 0)
        self.assertEqual(self.rank(self.candidate('慌啥子嘛', '村口吴老二')), 0)
        self.assertEqual(self.rank(self.candidate('慌啥子嘛', album='未知专辑')), 0)

    def test_existing_collection_still_matches(self):
        rank = recording_matcher('夜曲', '周杰伦', '十一月的萧邦')
        self.assertEqual(rank(self.candidate('夜曲', '周杰倫', '11月的蕭邦')), 2)
        self.assertEqual(rank(self.candidate('夜曲 (Live)', '周杰伦', '十一月的萧邦')), 0)

    def test_resolver_uses_configured_sources_and_keeps_search_behavior(self):
        client = server.app.test_client()
        with patch.object(server, 'search_stream', return_value=iter(())) as search:
            response = client.get('/api/discover/resolve', query_string={'title': '慌啥子嘛(赵本山版)', 'artist': '赵本山'})
            self.assertEqual(response.mimetype, 'text/event-stream')
            response.get_data()
            args = search.call_args.args
            self.assertEqual(args[1], server.SOURCE_ORDER)
            self.assertIn('JooxMusicClient', args[1])
            self.assertEqual(args[2](self.candidate('慌啥子嘛')), 1)

        with patch.object(server, 'search_stream', return_value=iter(())) as search:
            client.get('/api/search', query_string={'q': '夜曲', 'sources': 'MiguMusicClient'}).get_data()
            search.assert_called_once_with('夜曲', ['MiguMusicClient'], None)
        self.assertEqual(client.get('/api/discover/resolve?title=夜曲').status_code, 400)

    def test_only_matching_tracks_are_registered_without_cross_source_deduplication(self):
        def song(source, title):
            return SimpleNamespace(source=source, identifier='same-id', song_name=title,
                                   singers='赵本山', album='慌啥子嘛 (赵本山版)',
                                   ext='mp3', file_size='', duration='00:03:09', cover_url='',
                                   download_url='https://example.test/song.mp3')

        class Source:
            def __init__(self, source):
                self.source = source

            def _constructsearchurls(self, **kwargs):
                return ['https://example.test/search']

            def _search(self, *, song_infos, **kwargs):
                song_infos.extend([song(self.source, '慌啥子嘛(伴奏)'), song(self.source, '慌啥子嘛')])

        enabled = ['QQMusicClient', 'BodianMusicClient']
        with patch.object(server.MANAGER, 'client', side_effect=Source), patch.object(server.REGISTRY, 'add', return_value='token') as register:
            messages = list(server.search_stream('赵本山 慌啥子嘛', enabled, self.rank))
        results = [json.loads(msg.split('data: ', 1)[1]) for msg in messages if msg.startswith('event: result')]
        self.assertEqual(register.call_count, 2)
        self.assertEqual({(item['source'], item['match_rank']) for item in results}, {('QQ', 1), ('Bodian', 1)})


if __name__ == '__main__':
    unittest.main()
