/* ============================================================
   12월 고3 헌신예배 일정 — 데이터 파일 (data.js)

   ★ 이 파일만 고치면 페이지 내용이 바뀝니다.
     수정 → 저장 → 깃허브에 올리면 30~60초 뒤 페이지에 반영돼요.

   고치는 법
   1) title    : 페이지 제목
   2) people   : 인원 목록. name 만 바꾸면 화면 이름이 바뀝니다.
                 id 는 영어로 된 내부 이름(서로 겹치지만 않으면 됨).
                 color 는 그 사람 일정의 점·막대 색.
   3) events   : 일정.  date "2026-12-01"
                 start "18:30" end "20:00"  → 화면에 '18:30~20:00' 배지
                 start "오전~낮"            → 시각이 아닌 시간은 그대로 배지로
                 start ""                   → 화면에 '시간 미정' (회색 배지)
                 대상이 '전체'면 people: ["all"]
   4) todos    : 해야 할 일정 메모장 (체크리스트)
   5) holidays : 공휴일 (날짜: 이름)
   6) notice   : 메모장 아래 공지 한 줄 (비우면 안 나옴)
   ============================================================ */

window.SCHEDULE_DATA = {
  year: 2026,
  month: 12,
  title: "12월 고3 헌신예배 일정",
  subtitle: "2026년 12월 · 고3 헌신예배 준비 일정",

  /* 구글 시트(Apps Script 웹 앱) 주소. 비워 두면 아래 일정·메모장 내용으로만 동작해요.
     주소를 넣으면 페이지가 구글 시트에서 최신 내용을 불러오고,
     관리자 편집 저장도 구글 시트로 가서 모두에게 같이 반영됩니다. */
  apiUrl: "https://script.google.com/macros/s/AKfycbybpYr-B8B8Rbocgd1rt1naYm9X4hdfh8whls0akLnlnH9WmuZEXCkBLZmfoXriVIQf/exec",

  holidays: {
    "2026-12-25": "성탄절"
  },

  people: [
    { id: "siyeon",  name: "시연", color: "#4f46e5" },
    { id: "taehee",  name: "태희", color: "#0ea5e9" },
    { id: "sua",     name: "수아", color: "#14b8a6" },
    { id: "namhee",  name: "남희", color: "#f59e0b" },
    { id: "sunyong", name: "선용", color: "#ef4444" },
    { id: "gangyong",name: "강용", color: "#ec4899" },
    { id: "hoyoung", name: "호영", color: "#8b5cf6" },
    { id: "jinwoo",  name: "진우", color: "#10b981" },
    { id: "jiwon",   name: "지원", color: "#64748b" }
  ],

  events: [
    {
      id: "ev-01", date: "2026-12-01", start: "", end: "",
      title: "콘티 마감", place: "", memo: "",
      people: ["namhee", "sunyong"]
    },
    {
      id: "ev-02", date: "2026-12-01", start: "", end: "",
      title: "뉘쇼 및 마술쇼 1차", place: "", memo: "",
      people: ["gangyong", "hoyoung", "jinwoo"]
    },
    {
      id: "ev-03", date: "2026-12-02", start: "", end: "",
      title: "뉘쇼 및 마술쇼 내용 피드백", place: "", memo: "",
      people: ["all"]
    },
    {
      id: "ev-04", date: "2026-12-02", start: "", end: "",
      title: "예산안 1차", place: "", memo: "",
      people: ["siyeon", "taehee"]
    },
    {
      id: "ev-05", date: "2026-12-03", start: "", end: "",
      title: "뉘쇼 및 마술쇼 최종", place: "", memo: "",
      people: ["gangyong", "hoyoung", "jinwoo"]
    },
    {
      id: "ev-06", date: "2026-12-04", start: "", end: "",
      title: "하지원 촬영", place: "", memo: "",
      people: ["jiwon", "namhee", "sunyong"]
    },
    {
      id: "ev-07", date: "2026-12-05", start: "", end: "",
      title: "속여고 촬영", place: "", memo: "",
      people: ["sua", "taehee", "namhee", "sunyong"]
    },
    {
      id: "ev-08", date: "2026-12-06", start: "", end: "",
      title: "PPT 1차 마감", place: "", memo: "",
      people: ["sua"]
    },
    {
      id: "ev-09", date: "2026-12-08", start: "", end: "",
      title: "설고 및 속고 촬영", place: "", memo: "",
      people: ["siyeon", "namhee", "sunyong", "jinwoo", "gangyong", "hoyoung", "jiwon"]
    },
    {
      id: "ev-10", date: "2026-12-09", start: "", end: "",
      title: "PPT 최종 마감", place: "", memo: "",
      people: ["sua"]
    },
    {
      id: "ev-11", date: "2026-12-10", start: "", end: "",
      title: "사진 마감", place: "", memo: "옛날 사진, 학생회 사진 → 선용한테 보내기",
      people: ["all"]
    },
    {
      id: "ev-12", date: "2026-12-10", start: "", end: "",
      title: "합창 나레이션 녹음", place: "", memo: "선용이한테 보내기",
      people: ["all"]
    },
    {
      id: "ev-13", date: "2026-12-11", start: "", end: "",
      title: "관현악 인원 제외 촬영", place: "", memo: "",
      people: ["taehee", "gangyong", "jiwon", "namhee", "sunyong"]
    },
    {
      id: "ev-14", date: "2026-12-12", start: "", end: "",
      title: "억까재판 1차 연습", place: "", memo: "",
      people: ["siyeon", "sua", "taehee", "sunyong", "hoyoung", "jiwon", "namhee"]
    },
    {
      id: "ev-15", date: "2026-12-12", start: "", end: "",
      title: "음원 편집 마감", place: "", memo: "",
      people: ["sunyong"]
    },
    {
      id: "ev-16", date: "2026-12-13", start: "", end: "",
      title: "합창 및 춤 연습", place: "", memo: "",
      people: ["all"]
    },
    {
      id: "ev-17", date: "2026-12-14", start: "", end: "",
      title: "촬영", place: "", memo: "",
      people: ["all"]
    },
    {
      id: "ev-18", date: "2026-12-16", start: "", end: "",
      title: "억까재판 2차 연습", place: "", memo: "",
      people: ["siyeon", "sua", "taehee", "sunyong", "hoyoung", "jiwon", "namhee"]
    },
    {
      id: "ev-19", date: "2026-12-16", start: "", end: "",
      title: "편집 마감", place: "", memo: "",
      people: ["sunyong", "namhee"]
    },
    {
      id: "ev-20", date: "2026-12-17", start: "", end: "",
      title: "편집 관련 피드백 진행", place: "", memo: "",
      people: ["all"]
    },
    {
      id: "ev-21", date: "2026-12-18", start: "", end: "",
      title: "최종 편집 마감", place: "", memo: "",
      people: ["sunyong", "namhee"]
    },
    {
      id: "ev-22", date: "2026-12-18", start: "오전~낮", end: "",
      title: "합창 연습", place: "", memo: "오전~낮 중으로",
      people: ["all"]
    },
    {
      id: "ev-23", date: "2026-12-19", start: "", end: "",
      title: "고3 자체 리허설", place: "", memo: "",
      people: ["all"]
    },
    {
      id: "ev-24", date: "2026-12-20", start: "", end: "",
      title: "행사 리허설", place: "", memo: "문화부 등 참여",
      people: ["all"]
    },
    {
      id: "ev-25", date: "2026-12-27", start: "", end: "",
      title: "헌신 예배", place: "", memo: "당일",
      people: ["all"]
    }
  ],

  /* 해야 할 일정 메모장 — 기존 예시 3건 + 대장이 정리한 실제 준비 목록 10건 */
  todos: [
    { id: "td-01", text: "PPT 1차 마감 확인", due: "2026-12-06", done: false, people: ["sua"] },
    { id: "td-02", text: "사진·나레이션 선용에게 전달", due: "2026-12-10", done: false, people: ["all"] },
    { id: "td-03", text: "최종 편집 마감 확인", due: "2026-12-18", done: false, people: ["sunyong", "namhee"] },
    { id: "td-11", text: "마술쇼 연습 일정 2회 이상 잡고 공유하기", due: "", done: false, people: ["gangyong", "jinwoo"] },
    { id: "td-12", text: "뉘쇼 연습 일정 1회 이상 잡고 공유하기 · 도와줄 인원 포함 진행", due: "", done: false, people: ["namhee", "hoyoung", "sua"] },
    { id: "td-13", text: "글루건 & 심 가져오기", due: "", done: false, people: ["jiwon"] },
    { id: "td-14", text: "삐에로 옷 가져오기", due: "", done: false, people: ["sua"] },
    { id: "td-15", text: "이준우한테 물품 대여 물어보기", due: "", done: false, people: ["gangyong", "jinwoo", "hoyoung"] },
    { id: "td-16", text: "종이 인쇄할 거 디자인하기 · 의논 후 분배", due: "", done: false, people: ["all"] },
    { id: "td-17", text: "사전예고영상 또는 사진 등 제작 관련 의논 진행", due: "", done: false, people: ["all"] },
    { id: "td-18", text: "정기 일정 모여서 다시 정해보기", due: "", done: false, people: ["all"] },
    { id: "td-19", text: "전체 최종 리허설 후 등신대, 꽃, 배경영상, 책갈피 등 제작하기", due: "", done: false, people: ["all"] },
    { id: "td-20", text: "책갈피 제작 관련 디자인", due: "", done: false, people: ["namhee", "sunyong"] }
  ],

  notice: ""
};
