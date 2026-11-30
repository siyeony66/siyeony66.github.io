/* ============================================================
   12월 공용 일정 — 데이터 파일 (data.js)

   ★ 이 파일만 고치면 페이지 내용이 바뀝니다.
     저장하고 깃허브에 올리면 30~60초 뒤 페이지에 반영돼요.

   고치는 법
   1) people  : 인원 목록. name 만 바꾸면 화면 이름이 바뀝니다.
                id 는 영어/숫자 아무거나(서로 겹치지만 않으면 됨).
                color 는 그 사람 일정에 쓰일 색.
   2) events  : 일정. 5건이 샘플로 들어 있어요.
                date   "2026-12-01" 형식
                start  "18:30"  (종일 일정이면 "" 로 두고 allDay: true)
                people 대상 인원 id 배열.  '전체'면 ["all"]
   3) todos   : 해야 할 일정 메모장. people 을 안 쓰면 전체 공용.
   4) holidays: 공휴일 (날짜: 이름)
   5) notice  : 메모장 아래 공지 한 줄
   ============================================================ */

window.SCHEDULE_DATA = {
  year: 2026,
  month: 12,

  holidays: {
    "2026-12-25": "성탄절"
  },

  people: [
    { id: "siyeon", name: "시연",  color: "#4f46e5" },
    { id: "m1",     name: "팀원1", color: "#0ea5e9" },
    { id: "m2",     name: "팀원2", color: "#14b8a6" },
    { id: "m3",     name: "팀원3", color: "#f59e0b" },
    { id: "m4",     name: "팀원4", color: "#ef4444" },
    { id: "m5",     name: "팀원5", color: "#ec4899" },
    { id: "m6",     name: "팀원6", color: "#8b5cf6" },
    { id: "m7",     name: "팀원7", color: "#10b981" },
    { id: "m8",     name: "팀원8", color: "#64748b" }
  ],

  events: [
    {
      id: "ev-sample-1",
      date: "2026-12-01",
      start: "18:30",
      end: "20:00",
      title: "12월 전체 회의",
      place: "3층 회의실",
      memo: "12월 일정 확정하고 담당 나누기. 늦으면 단체톡에 미리 알려주기.",
      people: ["all"]
    },
    {
      id: "ev-sample-2",
      date: "2026-12-05",
      start: "09:30",
      end: "12:00",
      title: "겨울 봉사활동",
      place: "속초해수욕장 일대",
      memo: "9시 20분까지 시청 앞 집결 · 장갑과 핫팩 챙기기",
      people: ["siyeon", "m1", "m2"]
    },
    {
      id: "ev-sample-3",
      date: "2026-12-12",
      start: "14:00",
      end: "16:00",
      title: "송년 행사 준비",
      place: "도서관 세미나실",
      memo: "현수막, 상품, 사진 담당 나누고 준비물 목록 만들기",
      people: ["m3", "m4", "m5"]
    },
    {
      id: "ev-sample-4",
      date: "2026-12-25",
      start: "",
      end: "",
      allDay: true,
      title: "성탄절 휴무",
      place: "",
      memo: "이 날은 일정 없이 쉽니다. 급한 연락은 단체톡으로.",
      people: ["all"]
    },
    {
      id: "ev-sample-5",
      date: "2026-12-30",
      start: "17:00",
      end: "21:00",
      title: "송년회 · 한 해 회고",
      place: "속초 시내 식당",
      memo: "회비 15,000원 · 장소는 12/20에 확정해서 다시 공지",
      people: ["all"]
    }
  ],

  todos: [
    { id: "td-sample-1", text: "12월 회의실 예약 확정하기",     due: "2026-12-03", done: false, people: ["all"] },
    { id: "td-sample-2", text: "봉사활동 참가자 명단 정리",      due: "2026-12-04", done: false, people: ["siyeon"] },
    { id: "td-sample-3", text: "송년회 장소 후보 3곳 조사",      due: "2026-12-10", done: true,  people: ["m6"] }
  ],

  notice: "12월 20일까지 회비 납부 · 문의는 단체톡으로"
};
