-- =====================================================================
-- Promptune 예시 데이터 (Oracle)
-- promptune_create.sql을 실행한 뒤, 빈 테이블에서 한 번만 실행한다.
-- 이름과 내용은 모두 지어낸 것이다. 비밀번호는 진짜 해시가 아니라서
-- 이 계정들로는 로그인할 수 없다(로그인 테스트는 회원가입으로 새로 만든다).
-- 번호(PK)를 직접 넣었기 때문에 맨 아래에서 IDENTITY 번호를 이어서 쓰도록 맞춘다.
-- =====================================================================

SET DEFINE OFF;

-- 장르
INSERT INTO GENRE (genre_id, name) VALUES (1, '발라드');
INSERT INTO GENRE (genre_id, name) VALUES (2, '힙합');
INSERT INTO GENRE (genre_id, name) VALUES (3, '로파이');
INSERT INTO GENRE (genre_id, name) VALUES (4, '시티팝');
INSERT INTO GENRE (genre_id, name) VALUES (5, 'EDM');
INSERT INTO GENRE (genre_id, name) VALUES (6, 'R&B');

-- AI 도구
INSERT INTO AI_TOOL (ai_tool_id, name, website_url) VALUES (1, 'Suno', 'https://suno.com');
INSERT INTO AI_TOOL (ai_tool_id, name, website_url) VALUES (2, 'Udio', 'https://www.udio.com');
INSERT INTO AI_TOOL (ai_tool_id, name, website_url) VALUES (3, '기타', NULL);

-- 회원 (1번은 관리자)
INSERT INTO MEMBER (member_id, email, handle, password, nickname, bio, listening_visibility, role, created_at) VALUES (1, 'admin@promptune.test', 'promptune_admin', '$2b$10$SAMPLE.NOT.A.REAL.HASH', '프롬튠관리자', 'Promptune 운영 계정입니다.', 'PRIVATE', 'ADMIN', SYSDATE - 30);
INSERT INTO MEMBER (member_id, email, handle, password, nickname, bio, listening_visibility, role, created_at) VALUES (2, 'haneul@promptune.test', 'haneul_lofi', '$2b$10$SAMPLE.NOT.A.REAL.HASH', '하늘로파이', '새벽 감성 로파이를 AI로 만들어요.', 'PUBLIC', 'USER', SYSDATE - 25);
INSERT INTO MEMBER (member_id, email, handle, password, nickname, bio, listening_visibility, role, created_at) VALUES (3, 'minjun@promptune.test', 'minjun_beat', '$2b$10$SAMPLE.NOT.A.REAL.HASH', '민준비트', '힙합 비트 메이커. 리믹스 환영!', 'PUBLIC', 'USER', SYSDATE - 20);
INSERT INTO MEMBER (member_id, email, handle, password, nickname, bio, listening_visibility, role, created_at) VALUES (4, 'seoa@promptune.test', 'seoa_vocal', '$2b$10$SAMPLE.NOT.A.REAL.HASH', '서아보컬', 'AI 곡에 직접 노래를 얹어요.', 'FOLLOWER', 'USER', SYSDATE - 15);
INSERT INTO MEMBER (member_id, email, handle, password, nickname, bio, listening_visibility, role, created_at) VALUES (5, 'jiho@promptune.test', 'jiho_night', '$2b$10$SAMPLE.NOT.A.REAL.HASH', '지호의밤', '밤 드라이브 EDM 만듭니다.', 'PRIVATE', 'USER', SYSDATE - 10);

-- 팔로우
INSERT INTO FOLLOW (follower_id, following_id, created_at) VALUES (2, 3, SYSDATE - 9);
INSERT INTO FOLLOW (follower_id, following_id, created_at) VALUES (3, 2, SYSDATE - 9);
INSERT INTO FOLLOW (follower_id, following_id, created_at) VALUES (2, 4, SYSDATE - 9);
INSERT INTO FOLLOW (follower_id, following_id, created_at) VALUES (4, 2, SYSDATE - 9);
INSERT INTO FOLLOW (follower_id, following_id, created_at) VALUES (5, 2, SYSDATE - 9);
INSERT INTO FOLLOW (follower_id, following_id, created_at) VALUES (5, 3, SYSDATE - 9);
INSERT INTO FOLLOW (follower_id, following_id, created_at) VALUES (3, 4, SYSDATE - 9);
INSERT INTO FOLLOW (follower_id, following_id, created_at) VALUES (4, 5, SYSDATE - 9);

-- 곡 (5번은 1번의 리믹스, 6번은 5번의 리믹스)
INSERT INTO SONG (song_id, member_id, title, description, audio_url, cover_url, duration_sec, genre_id, lyrics,
  ai_tool_id, model_version, prompt, plan_type, commercial_allowed, human_part,
  parent_song_id, root_song_id, remix_depth, remix_type, remix_note, play_count, like_count, comment_count, created_at)
VALUES (1, 2, '비 오는 새벽 3시', '창밖에 비 오는 소리를 생각하며 만든 로파이예요.', '/uploads/audio/sample-1.mp3', '/uploads/cover/sample-1.jpg', 154, 3, TO_CLOB('창문을 두드리는 빗소리' || CHR(10) || '아직 잠들지 못한 새벽 세 시'),
  1, 'v4.5', 'lofi hip hop, rainy night, soft piano, vinyl crackle, 70bpm', 'PAID', 'Y', '작사',
  NULL, NULL, 0, NULL, NULL, 11, 3, 2, SYSDATE - 7);
INSERT INTO SONG (song_id, member_id, title, description, audio_url, cover_url, duration_sec, genre_id, lyrics,
  ai_tool_id, model_version, prompt, plan_type, commercial_allowed, human_part,
  parent_song_id, root_song_id, remix_depth, remix_type, remix_note, play_count, like_count, comment_count, created_at)
VALUES (2, 3, '서울 네온', '밤의 서울을 시티팝으로.', '/uploads/audio/sample-2.mp3', '/uploads/cover/sample-2.jpg', 201, 4, NULL,
  1, 'v4.5', '80s city pop, neon lights, funky bass, female vocal', 'FREE', 'N', NULL,
  NULL, NULL, 0, NULL, NULL, 1, 2, 0, SYSDATE - 6);
INSERT INTO SONG (song_id, member_id, title, description, audio_url, cover_url, duration_sec, genre_id, lyrics,
  ai_tool_id, model_version, prompt, plan_type, commercial_allowed, human_part,
  parent_song_id, root_song_id, remix_depth, remix_type, remix_note, play_count, like_count, comment_count, created_at)
VALUES (3, 4, '너의 계절', 'AI 반주에 직접 노래를 불렀어요.', '/uploads/audio/sample-3.mp3', '/uploads/cover/sample-3.jpg', 233, 1, TO_CLOB('너의 계절이 지나가도' || CHR(10) || '나는 여기 남아 있을게'),
  2, 'v1.5', 'korean ballad, piano and strings, emotional', 'PAID', 'Y', '보컬',
  NULL, NULL, 0, NULL, NULL, 7, 2, 0, SYSDATE - 6);
INSERT INTO SONG (song_id, member_id, title, description, audio_url, cover_url, duration_sec, genre_id, lyrics,
  ai_tool_id, model_version, prompt, plan_type, commercial_allowed, human_part,
  parent_song_id, root_song_id, remix_depth, remix_type, remix_note, play_count, like_count, comment_count, created_at)
VALUES (4, 5, '한강 드라이브', '한강 따라 달릴 때 듣는 곡.', '/uploads/audio/sample-4.mp3', '/uploads/cover/sample-4.jpg', 188, 5, NULL,
  1, 'v4.5', 'melodic EDM, night drive, synth arpeggio, 124bpm', 'PAID', 'Y', NULL,
  NULL, NULL, 0, NULL, NULL, 4, 2, 0, SYSDATE - 4);
INSERT INTO SONG (song_id, member_id, title, description, audio_url, cover_url, duration_sec, genre_id, lyrics,
  ai_tool_id, model_version, prompt, plan_type, commercial_allowed, human_part,
  parent_song_id, root_song_id, remix_depth, remix_type, remix_note, play_count, like_count, comment_count, created_at)
VALUES (5, 3, '비 오는 새벽 3시 (민준 리믹스)', '하늘로파이님 곡에 붐뱁 드럼을 얹었어요.', '/uploads/audio/sample-5.mp3', '/uploads/cover/sample-5.jpg', 170, 2, NULL,
  1, 'v4.5', 'boom bap remix, rainy lofi sample, hard drums', 'FREE', 'N', '편곡',
  1, 1, 1, 'REMIX', '드럼을 붐뱁으로 바꾸고 템포를 올림', 2, 1, 0, SYSDATE - 5);
INSERT INTO SONG (song_id, member_id, title, description, audio_url, cover_url, duration_sec, genre_id, lyrics,
  ai_tool_id, model_version, prompt, plan_type, commercial_allowed, human_part,
  parent_song_id, root_song_id, remix_depth, remix_type, remix_note, play_count, like_count, comment_count, created_at)
VALUES (6, 5, '비 오는 새벽 3시 (지호 나이트 버전)', '민준비트님 리믹스를 다시 리믹스했어요.', '/uploads/audio/sample-6.mp3', '/uploads/cover/sample-6.jpg', 195, 5, NULL,
  1, 'v4.5', 'future bass remix of boom bap lofi, night city', 'PAID', 'N', NULL,
  5, 1, 2, 'REMIX', '신스를 넣어 EDM 느낌으로', 1, 2, 0, SYSDATE - 2);

-- 제작 과정 (1번 곡)
INSERT INTO SONG_PROCESS (process_id, song_id, step_no, title, content, created_at) VALUES (1, 1, 1, '첫 프롬프트', 'lofi, rain, piano로 시작했어요.', SYSDATE - 7.4);
INSERT INTO SONG_PROCESS (process_id, song_id, step_no, title, content, created_at) VALUES (2, 1, 2, '프롬프트 수정', 'vinyl crackle을 넣고 템포를 70으로 낮췄어요.', SYSDATE - 7.3);
INSERT INTO SONG_PROCESS (process_id, song_id, step_no, title, content, created_at) VALUES (3, 1, 3, '가사 직접 쓰기', '후렴 가사는 제가 직접 썼어요.', SYSDATE - 7.2);

-- 곡 하트
INSERT INTO SONG_LIKE (member_id, song_id, created_at) VALUES (3, 1, SYSDATE - 3);
INSERT INTO SONG_LIKE (member_id, song_id, created_at) VALUES (4, 1, SYSDATE - 3);
INSERT INTO SONG_LIKE (member_id, song_id, created_at) VALUES (5, 1, SYSDATE - 3);
INSERT INTO SONG_LIKE (member_id, song_id, created_at) VALUES (2, 2, SYSDATE - 3);
INSERT INTO SONG_LIKE (member_id, song_id, created_at) VALUES (4, 2, SYSDATE - 3);
INSERT INTO SONG_LIKE (member_id, song_id, created_at) VALUES (2, 3, SYSDATE - 3);
INSERT INTO SONG_LIKE (member_id, song_id, created_at) VALUES (5, 3, SYSDATE - 3);
INSERT INTO SONG_LIKE (member_id, song_id, created_at) VALUES (2, 4, SYSDATE - 3);
INSERT INTO SONG_LIKE (member_id, song_id, created_at) VALUES (3, 4, SYSDATE - 3);
INSERT INTO SONG_LIKE (member_id, song_id, created_at) VALUES (2, 5, SYSDATE - 3);
INSERT INTO SONG_LIKE (member_id, song_id, created_at) VALUES (2, 6, SYSDATE - 3);
INSERT INTO SONG_LIKE (member_id, song_id, created_at) VALUES (3, 6, SYSDATE - 3);

-- 재생 기록 (30초 미만, 자기 곡 재생은 is_counted = 'N')
INSERT INTO PLAY_HISTORY (play_id, member_id, guest_key, song_id, played_at, listened_sec, is_counted, source, source_id) VALUES (1, 3, NULL, 1, SYSDATE - 6.5, 154, 'Y', 'FEED', NULL);
INSERT INTO PLAY_HISTORY (play_id, member_id, guest_key, song_id, played_at, listened_sec, is_counted, source, source_id) VALUES (2, 2, NULL, 3, SYSDATE - 6.0, 233, 'Y', 'DETAIL', NULL);
INSERT INTO PLAY_HISTORY (play_id, member_id, guest_key, song_id, played_at, listened_sec, is_counted, source, source_id) VALUES (3, 2, NULL, 3, SYSDATE - 5.1, 233, 'Y', 'DETAIL', NULL);
INSERT INTO PLAY_HISTORY (play_id, member_id, guest_key, song_id, played_at, listened_sec, is_counted, source, source_id) VALUES (4, 2, NULL, 2, SYSDATE - 5, 201, 'Y', 'CHART', NULL);
INSERT INTO PLAY_HISTORY (play_id, member_id, guest_key, song_id, played_at, listened_sec, is_counted, source, source_id) VALUES (5, 3, NULL, 1, SYSDATE - 5.0, 154, 'Y', 'FEED', NULL);
INSERT INTO PLAY_HISTORY (play_id, member_id, guest_key, song_id, played_at, listened_sec, is_counted, source, source_id) VALUES (6, 4, NULL, 1, SYSDATE - 5, 154, 'Y', 'PLAYLIST', 1);
INSERT INTO PLAY_HISTORY (play_id, member_id, guest_key, song_id, played_at, listened_sec, is_counted, source, source_id) VALUES (7, 2, NULL, 3, SYSDATE - 4.2, 233, 'Y', 'DETAIL', NULL);
INSERT INTO PLAY_HISTORY (play_id, member_id, guest_key, song_id, played_at, listened_sec, is_counted, source, source_id) VALUES (8, 3, NULL, 3, SYSDATE - 4, 120, 'Y', 'FEED', NULL);
INSERT INTO PLAY_HISTORY (play_id, member_id, guest_key, song_id, played_at, listened_sec, is_counted, source, source_id) VALUES (9, 4, NULL, 1, SYSDATE - 4, 154, 'Y', 'PLAYLIST', 1);
INSERT INTO PLAY_HISTORY (play_id, member_id, guest_key, song_id, played_at, listened_sec, is_counted, source, source_id) VALUES (10, 5, NULL, 1, SYSDATE - 4, 154, 'Y', 'CHART', NULL);
INSERT INTO PLAY_HISTORY (play_id, member_id, guest_key, song_id, played_at, listened_sec, is_counted, source, source_id) VALUES (11, 3, NULL, 1, SYSDATE - 3.5, 154, 'Y', 'FEED', NULL);
INSERT INTO PLAY_HISTORY (play_id, member_id, guest_key, song_id, played_at, listened_sec, is_counted, source, source_id) VALUES (12, 4, NULL, 5, SYSDATE - 3.5, 170, 'Y', 'FEED', NULL);
INSERT INTO PLAY_HISTORY (play_id, member_id, guest_key, song_id, played_at, listened_sec, is_counted, source, source_id) VALUES (13, 2, NULL, 3, SYSDATE - 3.3, 233, 'Y', 'DETAIL', NULL);
INSERT INTO PLAY_HISTORY (play_id, member_id, guest_key, song_id, played_at, listened_sec, is_counted, source, source_id) VALUES (14, 2, NULL, 4, SYSDATE - 3, 188, 'Y', 'FEED', NULL);
INSERT INTO PLAY_HISTORY (play_id, member_id, guest_key, song_id, played_at, listened_sec, is_counted, source, source_id) VALUES (15, 4, NULL, 1, SYSDATE - 3, 154, 'Y', 'PLAYLIST', 1);
INSERT INTO PLAY_HISTORY (play_id, member_id, guest_key, song_id, played_at, listened_sec, is_counted, source, source_id) VALUES (16, 5, NULL, 1, SYSDATE - 3, 154, 'Y', 'CHART', NULL);
INSERT INTO PLAY_HISTORY (play_id, member_id, guest_key, song_id, played_at, listened_sec, is_counted, source, source_id) VALUES (17, 5, NULL, 5, SYSDATE - 3, 170, 'Y', 'DETAIL', NULL);
INSERT INTO PLAY_HISTORY (play_id, member_id, guest_key, song_id, played_at, listened_sec, is_counted, source, source_id) VALUES (18, 4, NULL, 2, SYSDATE - 2.5, 15, 'N', 'SEARCH', NULL);
INSERT INTO PLAY_HISTORY (play_id, member_id, guest_key, song_id, played_at, listened_sec, is_counted, source, source_id) VALUES (19, 2, NULL, 3, SYSDATE - 2.4, 233, 'Y', 'DETAIL', NULL);
INSERT INTO PLAY_HISTORY (play_id, member_id, guest_key, song_id, played_at, listened_sec, is_counted, source, source_id) VALUES (20, 2, NULL, 4, SYSDATE - 2, 188, 'Y', 'FEED', NULL);
INSERT INTO PLAY_HISTORY (play_id, member_id, guest_key, song_id, played_at, listened_sec, is_counted, source, source_id) VALUES (21, 3, NULL, 1, SYSDATE - 2.0, 154, 'Y', 'FEED', NULL);
INSERT INTO PLAY_HISTORY (play_id, member_id, guest_key, song_id, played_at, listened_sec, is_counted, source, source_id) VALUES (22, 5, NULL, 1, SYSDATE - 2, 154, 'Y', 'CHART', NULL);
INSERT INTO PLAY_HISTORY (play_id, member_id, guest_key, song_id, played_at, listened_sec, is_counted, source, source_id) VALUES (23, NULL, '7f3c9a1e-2b4d-4e8f-9a6b-1c2d3e4f5a6b', 1, SYSDATE - 2, 154, 'Y', 'CHART', NULL);
INSERT INTO PLAY_HISTORY (play_id, member_id, guest_key, song_id, played_at, listened_sec, is_counted, source, source_id) VALUES (24, 2, NULL, 3, SYSDATE - 1.5, 233, 'Y', 'DETAIL', NULL);
INSERT INTO PLAY_HISTORY (play_id, member_id, guest_key, song_id, played_at, listened_sec, is_counted, source, source_id) VALUES (25, 3, NULL, 6, SYSDATE - 1.5, 195, 'Y', 'PLAYLIST', 1);
INSERT INTO PLAY_HISTORY (play_id, member_id, guest_key, song_id, played_at, listened_sec, is_counted, source, source_id) VALUES (26, NULL, '7f3c9a1e-2b4d-4e8f-9a6b-1c2d3e4f5a6b', 4, SYSDATE - 1.2, 188, 'Y', 'CHART', NULL);
INSERT INTO PLAY_HISTORY (play_id, member_id, guest_key, song_id, played_at, listened_sec, is_counted, source, source_id) VALUES (27, 2, NULL, 4, SYSDATE - 1, 188, 'Y', 'FEED', NULL);
INSERT INTO PLAY_HISTORY (play_id, member_id, guest_key, song_id, played_at, listened_sec, is_counted, source, source_id) VALUES (28, 5, NULL, 6, SYSDATE - 1, 195, 'N', 'DETAIL', NULL);
INSERT INTO PLAY_HISTORY (play_id, member_id, guest_key, song_id, played_at, listened_sec, is_counted, source, source_id) VALUES (29, 3, NULL, 2, SYSDATE - 0.5, 201, 'N', 'DETAIL', NULL);

-- 플레이리스트
INSERT INTO PLAYLIST (playlist_id, member_id, title, description, created_at) VALUES (1, 2, '새벽에 듣는 AI 로파이', '잠 안 오는 밤에 틀어 두는 곡들', SYSDATE - 2.2);
INSERT INTO PLAYLIST (playlist_id, member_id, title, description, created_at) VALUES (2, 4, '드라이브할 때', '창문 열고 달릴 때', SYSDATE - 2);
INSERT INTO PLAYLIST_SONG (playlist_id, song_id, sort_order, added_at) VALUES (1, 1, 1, SYSDATE - 2);
INSERT INTO PLAYLIST_SONG (playlist_id, song_id, sort_order, added_at) VALUES (1, 5, 2, SYSDATE - 2);
INSERT INTO PLAYLIST_SONG (playlist_id, song_id, sort_order, added_at) VALUES (1, 6, 3, SYSDATE - 2);
INSERT INTO PLAYLIST_SONG (playlist_id, song_id, sort_order, added_at) VALUES (2, 2, 1, SYSDATE - 2);
INSERT INTO PLAYLIST_SONG (playlist_id, song_id, sort_order, added_at) VALUES (2, 4, 2, SYSDATE - 2);

-- 게시글 (6번은 4번 리포스트, 7번은 2번 인용)
INSERT INTO POST (post_id, member_id, post_type, content, image_url, song_id, playlist_id, quote_post_id, like_count, comment_count, created_at) VALUES (1, 2, 'NEW_SONG', '새 곡 올렸어요! 비 오는 날 새벽 감성 #로파이 #Suno', NULL, 1, NULL, NULL, 3, 2, SYSDATE - 6.9);
INSERT INTO POST (post_id, member_id, post_type, content, image_url, song_id, playlist_id, quote_post_id, like_count, comment_count, created_at) VALUES (2, 3, 'REMIX', '하늘로파이님 곡을 붐뱁으로 리믹스해 봤어요 #리믹스 #로파이', NULL, 5, NULL, NULL, 2, 1, SYSDATE - 4.9);
INSERT INTO POST (post_id, member_id, post_type, content, image_url, song_id, playlist_id, quote_post_id, like_count, comment_count, created_at) VALUES (3, 4, 'NORMAL', 'AI 반주에 보컬 녹음하는 과정 공유해요. 생각보다 재밌어요 #보컬', '/uploads/post/sample-3.jpg', NULL, NULL, NULL, 2, 0, SYSDATE - 4.2);
INSERT INTO POST (post_id, member_id, post_type, content, image_url, song_id, playlist_id, quote_post_id, like_count, comment_count, created_at) VALUES (4, 5, 'NEW_SONG', '밤 드라이브용 EDM 나왔습니다 #EDM', NULL, 4, NULL, NULL, 3, 1, SYSDATE - 3.9);
INSERT INTO POST (post_id, member_id, post_type, content, image_url, song_id, playlist_id, quote_post_id, like_count, comment_count, created_at) VALUES (5, 2, 'PLAYLIST', '새벽에 듣기 좋은 곡들 모아 봤어요 #플레이리스트', NULL, NULL, 1, NULL, 1, 0, SYSDATE - 2.1);
INSERT INTO POST (post_id, member_id, post_type, content, image_url, song_id, playlist_id, quote_post_id, like_count, comment_count, created_at) VALUES (6, 3, 'REPOST', NULL, NULL, NULL, NULL, 4, 0, 0, SYSDATE - 1.4);
INSERT INTO POST (post_id, member_id, post_type, content, image_url, song_id, playlist_id, quote_post_id, like_count, comment_count, created_at) VALUES (7, 5, 'QUOTE', '리믹스의 리믹스까지 만들어 봤어요. 계보 구경해 보세요', NULL, 6, NULL, 2, 1, 0, SYSDATE - 1.9);

-- 게시글 하트
INSERT INTO POST_LIKE (member_id, post_id, created_at) VALUES (3, 1, SYSDATE - 1);
INSERT INTO POST_LIKE (member_id, post_id, created_at) VALUES (4, 1, SYSDATE - 1);
INSERT INTO POST_LIKE (member_id, post_id, created_at) VALUES (5, 1, SYSDATE - 1);
INSERT INTO POST_LIKE (member_id, post_id, created_at) VALUES (2, 2, SYSDATE - 1);
INSERT INTO POST_LIKE (member_id, post_id, created_at) VALUES (5, 2, SYSDATE - 1);
INSERT INTO POST_LIKE (member_id, post_id, created_at) VALUES (2, 3, SYSDATE - 1);
INSERT INTO POST_LIKE (member_id, post_id, created_at) VALUES (3, 3, SYSDATE - 1);
INSERT INTO POST_LIKE (member_id, post_id, created_at) VALUES (2, 4, SYSDATE - 1);
INSERT INTO POST_LIKE (member_id, post_id, created_at) VALUES (3, 4, SYSDATE - 1);
INSERT INTO POST_LIKE (member_id, post_id, created_at) VALUES (4, 4, SYSDATE - 1);
INSERT INTO POST_LIKE (member_id, post_id, created_at) VALUES (4, 5, SYSDATE - 1);
INSERT INTO POST_LIKE (member_id, post_id, created_at) VALUES (3, 7, SYSDATE - 1);

-- 해시태그
INSERT INTO POST_TAG (post_id, tag_name) VALUES (1, '로파이');
INSERT INTO POST_TAG (post_id, tag_name) VALUES (1, 'Suno');
INSERT INTO POST_TAG (post_id, tag_name) VALUES (2, '리믹스');
INSERT INTO POST_TAG (post_id, tag_name) VALUES (2, '로파이');
INSERT INTO POST_TAG (post_id, tag_name) VALUES (3, '보컬');
INSERT INTO POST_TAG (post_id, tag_name) VALUES (4, 'EDM');
INSERT INTO POST_TAG (post_id, tag_name) VALUES (5, '플레이리스트');

-- 댓글 (2번은 1번의 대댓글, 3·4번은 1번 곡의 구간 댓글)
INSERT INTO COMMENTS (comment_id, member_id, post_id, song_id, parent_id, content, time_sec, created_at) VALUES (1, 3, 1, NULL, NULL, '분위기 최고예요. 공부할 때 틀어둘게요!', NULL, SYSDATE - 5.8);
INSERT INTO COMMENTS (comment_id, member_id, post_id, song_id, parent_id, content, time_sec, created_at) VALUES (2, 2, 1, NULL, 1, '감사합니다! 즐겁게 들어 주세요.', NULL, SYSDATE - 5.7);
INSERT INTO COMMENTS (comment_id, member_id, post_id, song_id, parent_id, content, time_sec, created_at) VALUES (3, 4, NULL, 1, NULL, '45초쯤 피아노 나오는 부분 너무 좋아요', 45, SYSDATE - 5);
INSERT INTO COMMENTS (comment_id, member_id, post_id, song_id, parent_id, content, time_sec, created_at) VALUES (4, 5, NULL, 1, NULL, '1분 32초 빗소리 전환 미쳤다', 92, SYSDATE - 4);
INSERT INTO COMMENTS (comment_id, member_id, post_id, song_id, parent_id, content, time_sec, created_at) VALUES (5, 2, 2, NULL, NULL, '제 곡이 이렇게 바뀌다니 신기해요', NULL, SYSDATE - 4.5);
INSERT INTO COMMENTS (comment_id, member_id, post_id, song_id, parent_id, content, time_sec, created_at) VALUES (6, 3, 4, NULL, NULL, '드라이브할 때 딱이네요', NULL, SYSDATE - 2.8);

-- 채팅방: 1번은 하늘로파이와 민준비트의 DM, 2번은 그룹방
INSERT INTO CHAT_ROOM (room_id, room_type, title, last_message_at, created_at) VALUES (1, 'DM', NULL, SYSDATE - 4.4, SYSDATE - 5.5);
INSERT INTO CHAT_ROOM (room_id, room_type, title, last_message_at, created_at) VALUES (2, 'GROUP', '로파이 협업방', SYSDATE - 2.0, SYSDATE - 2.3);

-- 채팅방 참여자 (last_read_message_id로 안 읽은 수를 센다)
INSERT INTO CHAT_MEMBER (room_id, member_id, last_read_message_id, joined_at) VALUES (1, 2, 3, SYSDATE - 5.5);
INSERT INTO CHAT_MEMBER (room_id, member_id, last_read_message_id, joined_at) VALUES (1, 3, 2, SYSDATE - 5.5);
INSERT INTO CHAT_MEMBER (room_id, member_id, last_read_message_id, joined_at) VALUES (2, 2, 6, SYSDATE - 2.3);
INSERT INTO CHAT_MEMBER (room_id, member_id, last_read_message_id, joined_at) VALUES (2, 3, 5, SYSDATE - 2.3);
INSERT INTO CHAT_MEMBER (room_id, member_id, last_read_message_id, joined_at) VALUES (2, 5, 7, SYSDATE - 2.3);

-- 메시지 (MUSIC·POST·PLAYLIST는 ref_id에 공유한 번호)
INSERT INTO CHAT_MESSAGE (message_id, room_id, sender_id, message_type, content, ref_id, created_at) VALUES (1, 1, 3, 'TEXT', '곡 너무 좋아요. 리믹스해도 될까요?', NULL, SYSDATE - 5.5);
INSERT INTO CHAT_MESSAGE (message_id, room_id, sender_id, message_type, content, ref_id, created_at) VALUES (2, 1, 2, 'TEXT', '그럼요! 기대할게요', NULL, SYSDATE - 5.45);
INSERT INTO CHAT_MESSAGE (message_id, room_id, sender_id, message_type, content, ref_id, created_at) VALUES (3, 1, 3, 'MUSIC', '리믹스 완성했어요. 들어 보세요', 5, SYSDATE - 4.95);
INSERT INTO CHAT_MESSAGE (message_id, room_id, sender_id, message_type, content, ref_id, created_at) VALUES (4, 1, 2, 'POST', '피드에도 소개해 주셔서 감사해요', 2, SYSDATE - 4.4);
INSERT INTO CHAT_MESSAGE (message_id, room_id, sender_id, message_type, content, ref_id, created_at) VALUES (5, 2, NULL, 'SYSTEM', '하늘로파이님이 방을 만들었어요', NULL, SYSDATE - 2.3);
INSERT INTO CHAT_MESSAGE (message_id, room_id, sender_id, message_type, content, ref_id, created_at) VALUES (6, 2, 2, 'TEXT', '다음 곡 같이 만들어 봐요!', NULL, SYSDATE - 2.25);
INSERT INTO CHAT_MESSAGE (message_id, room_id, sender_id, message_type, content, ref_id, created_at) VALUES (7, 2, 5, 'PLAYLIST', '참고할 곡 모아 둔 플레이리스트예요', 1, SYSDATE - 2.0);

-- 알림
INSERT INTO NOTIFICATION (noti_id, receiver_id, sender_id, noti_type, target_type, target_id, message, is_read, created_at) VALUES (1, 2, 3, 'FOLLOW', 'MEMBER', 3, '민준비트님이 회원님을 팔로우했어요', 'Y', SYSDATE - 9);
INSERT INTO NOTIFICATION (noti_id, receiver_id, sender_id, noti_type, target_type, target_id, message, is_read, created_at) VALUES (2, 2, 3, 'POST_LIKE', 'POST', 1, '민준비트님이 회원님의 글을 좋아해요', 'Y', SYSDATE - 5.9);
INSERT INTO NOTIFICATION (noti_id, receiver_id, sender_id, noti_type, target_type, target_id, message, is_read, created_at) VALUES (3, 2, 3, 'REMIX', 'SONG', 5, '민준비트님이 회원님의 곡을 리믹스했어요', 'N', SYSDATE - 4.9);
INSERT INTO NOTIFICATION (noti_id, receiver_id, sender_id, noti_type, target_type, target_id, message, is_read, created_at) VALUES (4, 2, 4, 'COMMENT', 'SONG', 1, '서아보컬님이 회원님의 곡에 댓글을 남겼어요', 'N', SYSDATE - 5);
INSERT INTO NOTIFICATION (noti_id, receiver_id, sender_id, noti_type, target_type, target_id, message, is_read, created_at) VALUES (5, 3, 2, 'MESSAGE', 'CHAT_ROOM', 1, '하늘로파이님이 메시지를 보냈어요', 'N', SYSDATE - 4.4);
INSERT INTO NOTIFICATION (noti_id, receiver_id, sender_id, noti_type, target_type, target_id, message, is_read, created_at) VALUES (6, 5, NULL, 'NOTICE', 'MEMBER', 5, 'Promptune 오픈 공지를 확인해 주세요', 'N', SYSDATE - 8);

-- 신고와 공지
INSERT INTO REPORT (report_id, reporter_id, target_type, target_id, reason_code, detail, created_at) VALUES (1, 4, 'SONG', 2, 'FAKE_AI', '사용한 AI 도구 정보가 실제와 다른 것 같아요', SYSDATE - 1);
INSERT INTO NOTICE (notice_id, admin_id, title, content, is_pinned, created_at) VALUES (1, 1, 'Promptune 오픈 안내', 'AI 음악 창작자들의 SNS, Promptune이 문을 열었어요. 곡을 올리고 리믹스해 보세요.', 'Y', SYSDATE - 8);

COMMIT;

-- =====================================================================
-- 번호를 직접 넣었으니, 앱에서 새로 INSERT할 때 다음 번호부터 쓰도록 맞춘다.
-- =====================================================================
ALTER TABLE GENRE MODIFY (genre_id GENERATED BY DEFAULT AS IDENTITY (START WITH LIMIT VALUE));
ALTER TABLE AI_TOOL MODIFY (ai_tool_id GENERATED BY DEFAULT AS IDENTITY (START WITH LIMIT VALUE));
ALTER TABLE MEMBER MODIFY (member_id GENERATED BY DEFAULT AS IDENTITY (START WITH LIMIT VALUE));
ALTER TABLE SONG MODIFY (song_id GENERATED BY DEFAULT AS IDENTITY (START WITH LIMIT VALUE));
ALTER TABLE SONG_PROCESS MODIFY (process_id GENERATED BY DEFAULT AS IDENTITY (START WITH LIMIT VALUE));
ALTER TABLE PLAY_HISTORY MODIFY (play_id GENERATED BY DEFAULT AS IDENTITY (START WITH LIMIT VALUE));
ALTER TABLE PLAYLIST MODIFY (playlist_id GENERATED BY DEFAULT AS IDENTITY (START WITH LIMIT VALUE));
ALTER TABLE POST MODIFY (post_id GENERATED BY DEFAULT AS IDENTITY (START WITH LIMIT VALUE));
ALTER TABLE COMMENTS MODIFY (comment_id GENERATED BY DEFAULT AS IDENTITY (START WITH LIMIT VALUE));
ALTER TABLE CHAT_ROOM MODIFY (room_id GENERATED BY DEFAULT AS IDENTITY (START WITH LIMIT VALUE));
ALTER TABLE CHAT_MESSAGE MODIFY (message_id GENERATED BY DEFAULT AS IDENTITY (START WITH LIMIT VALUE));
ALTER TABLE NOTIFICATION MODIFY (noti_id GENERATED BY DEFAULT AS IDENTITY (START WITH LIMIT VALUE));
ALTER TABLE REPORT MODIFY (report_id GENERATED BY DEFAULT AS IDENTITY (START WITH LIMIT VALUE));
ALTER TABLE NOTICE MODIFY (notice_id GENERATED BY DEFAULT AS IDENTITY (START WITH LIMIT VALUE));

-- 확인용 쿼리: 각각 줄이 나오면 성공
-- 이번 주 차트
SELECT s.title, m.nickname, COUNT(*) AS plays
FROM PLAY_HISTORY p JOIN SONG s ON s.song_id = p.song_id JOIN MEMBER m ON m.member_id = s.member_id
WHERE p.is_counted = 'Y' AND p.played_at >= SYSDATE - 7
GROUP BY s.title, m.nickname
ORDER BY plays DESC;

-- 하늘로파이(2번)가 제일 많이 들은 곡
SELECT s.title, COUNT(*) AS cnt
FROM PLAY_HISTORY p JOIN SONG s ON s.song_id = p.song_id
WHERE p.member_id = 2 AND p.is_counted = 'Y'
GROUP BY s.title
ORDER BY cnt DESC
FETCH FIRST 3 ROWS ONLY;

-- 하늘로파이(2번)의 팔로잉 피드
SELECT p.post_id, m.nickname, p.post_type, p.content, p.like_count, p.created_at
FROM POST p JOIN MEMBER m ON m.member_id = p.member_id
WHERE p.member_id IN (SELECT following_id FROM FOLLOW WHERE follower_id = 2)
  AND p.deleted_at IS NULL
ORDER BY p.created_at DESC;

-- 민준비트(3번)의 채팅방별 안 읽은 메시지 수
SELECT cm.room_id, COUNT(msg.message_id) AS unread
FROM CHAT_MEMBER cm
LEFT JOIN CHAT_MESSAGE msg
  ON msg.room_id = cm.room_id AND msg.message_id > NVL(cm.last_read_message_id, 0)
 AND NVL(msg.sender_id, 0) <> cm.member_id
WHERE cm.member_id = 3
GROUP BY cm.room_id;

-- 1번 곡의 리믹스 계보
SELECT LPAD(' ', (LEVEL - 1) * 2) || title AS tree, remix_depth
FROM SONG
START WITH song_id = 1
CONNECT BY PRIOR song_id = parent_song_id
ORDER SIBLINGS BY created_at;
