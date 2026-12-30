-- =====================================================================
-- Promptune 변경 01: MEMBER에 @아이디(handle) 칸 추가 (Oracle)
-- 이미 promptune_create.sql과 promptune_sample.sql을 실행한 DB에 한 번만 실행해요.
-- 실행: SQL Developer에서 promptune 접속으로 워크시트를 열고 붙여 넣은 뒤 F5
-- (새로 처음부터 만드는 경우에는 필요 없어요. create 파일에 이미 들어 있어요.)
-- =====================================================================

-- 1) 칸 추가 (처음엔 비어 있어도 되게)
ALTER TABLE MEMBER ADD (handle VARCHAR2(20 CHAR));

-- 2) 예시 회원 5명의 아이디
UPDATE MEMBER SET handle = 'promptune_admin' WHERE member_id = 1;
UPDATE MEMBER SET handle = 'haneul_lofi'     WHERE member_id = 2;
UPDATE MEMBER SET handle = 'minjun_beat'     WHERE member_id = 3;
UPDATE MEMBER SET handle = 'seoa_vocal'      WHERE member_id = 4;
UPDATE MEMBER SET handle = 'jiho_night'      WHERE member_id = 5;

-- 3) 회원가입으로 직접 만든 테스트 계정은 user6, user7 ... 처럼 채워요
UPDATE MEMBER SET handle = 'user' || member_id WHERE handle IS NULL;
COMMIT;

-- 4) 이제 꼭 있어야 하고, 겹치면 안 되고, 정해진 글자만 쓰게 막기
ALTER TABLE MEMBER MODIFY (handle NOT NULL);
ALTER TABLE MEMBER ADD CONSTRAINT uq_member_handle UNIQUE (handle);
ALTER TABLE MEMBER ADD CONSTRAINT ck_member_handle CHECK (REGEXP_LIKE(handle, '^[a-z0-9_]{3,20}$'));

-- 확인: 모든 회원에 아이디가 보이면 성공
SELECT member_id, email, handle, nickname FROM MEMBER ORDER BY member_id;
