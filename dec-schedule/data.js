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
   5) program  : 회의록 정리본 — 1부·2부 구성, 역할, 노래, 진진가 퀴즈
   6) holidays : 공휴일 (날짜: 이름)
   7) notice   : 메모장 아래 공지 한 줄 (비우면 안 나옴)

   ※ 아래 events·todos 는 구글 시트와 같은 내용입니다.
     (시트에 연결되면 시트 내용으로 새로 그려요. 여기 값은 연결이
      안 될 때 보여 주는 기본값입니다.)
   ============================================================ */

window.SCHEDULE_DATA = {
  year: 2026,
  month: 12,
  title: "12월 고3 헌신예배 일정",
  docTitle: "고3의 조건 · 12월 고3 헌신예배 일정",
  subtitle: "〈고3의 조건〉 · 2026년 12월 준비 일정",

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
      id: "ev-01", date: "2026-12-10", start: "", end: "",
      title: "홍보영상",
      place: "",
      memo: "파트: 연애의 조건, 촛불 = 고3 전부 / 체포하겠어 = 진우 남희 시연 / 레드레드 = 호영 지원 강용 / 동그라미 위에 손가락 올려주세요 = 선용 수아 태희",
      people: ["all"]
    },
    {
      id: "ev-02", date: "2026-12-11", start: "", end: "",
      title: "행사포스터 디자인 만들기", place: "", memo: "",
      people: ["jinwoo"]
    },
    {
      id: "ev-03", date: "2026-12-12", start: "", end: "",
      title: "큐카드와 대본 (사회자 멘트 대본 및 큐카드 제작)", place: "", memo: "",
      people: ["siyeon"]
    },
    {
      id: "ev-04", date: "2026-12-12", start: "", end: "",
      title: "예산안 작성", place: "", memo: "",
      people: ["sua"]
    },
    {
      id: "ev-05", date: "2026-12-13", start: "", end: "",
      title: "초중고 PPT 제작 (토크레이션 PPT 포함)", place: "", memo: "",
      people: ["hoyoung", "sua"]
    },
    {
      id: "ev-06", date: "2026-12-13", start: "", end: "",
      title: "찬기 PPT 제작", place: "", memo: "",
      people: ["taehee"]
    },
    {
      id: "ev-07", date: "2026-12-15", start: "", end: "",
      title: "영상 편집 마감", place: "", memo: "",
      people: ["namhee", "sunyong"]
    },
    {
      id: "ev-08", date: "2026-12-27", start: "", end: "",
      title: "헌신예배 〈고3의 조건〉", place: "",
      memo: "1부 오프닝 초등 중등 고등 / 2부 찬기 영상편지 합창",
      people: ["all"]
    },
    {
      id: "ev-09", date: "2026-12-18", start: "", end: "",
      title: "전체 리허설 (촬영본 보내기)", place: "", memo: "",
      people: ["all"]
    },
    {
      id: "ev-10", date: "2026-12-19", start: "15:00", end: "",
      title: "고3 연습", place: "", memo: "",
      people: ["all"]
    },
    {
      id: "ev-11", date: "2026-12-21", start: "19:30 이후", end: "",
      title: "스텝 조율 연습", place: "",
      memo: "구남희: 생일·가족 일정으로 참여 어려움",
      people: ["siyeon", "taehee", "sua", "sunyong", "gangyong", "hoyoung", "jinwoo", "jiwon"]
    },
    {
      id: "ev-12", date: "2026-12-22", start: "19:30 이후", end: "",
      title: "스텝 조율 연습", place: "", memo: "",
      people: ["all"]
    },
    {
      id: "ev-13", date: "2026-12-23", start: "21:00 이후", end: "",
      title: "스텝 조율 연습", place: "",
      memo: "유시연: 출타로 참여 어려움",
      people: ["taehee", "sua", "namhee", "sunyong", "gangyong", "hoyoung", "jinwoo", "jiwon"]
    },
    {
      id: "ev-14", date: "2026-12-26", start: "", end: "",
      title: "스텝 조율 연습", place: "",
      memo: "시간 맞춰야 함 (스텝과 조율 필요)",
      people: ["all"]
    }
  ],

  /* 해야 할 일정 메모장 — 12/10 회의록 '해야할것' 8건 + 준비물·복장 체크 3건 */
  todos: [
    { id: "td-01", text: "초중고 PPT 제작 (호영, 수아)", due: "2026-12-13", done: false, people: ["hoyoung", "sua"] },
    { id: "td-02", text: "찬기 PPT 제작 (태희)", due: "2026-12-13", done: false, people: ["taehee"] },
    { id: "td-03", text: "행사포스터 디자인 만들기 (진우)", due: "2026-12-11", done: false, people: ["jinwoo"] },
    { id: "td-04", text: "큐카드와 대본 만들기 (사회자 멘트 대본, 유시연)", due: "2026-12-12", done: false, people: ["siyeon"] },
    { id: "td-05", text: "등신대 만들기 (강용, 지원)", due: "", done: false, people: ["gangyong", "jiwon"] },
    { id: "td-06", text: "예산안 작성 (수아)", due: "2026-12-12", done: false, people: ["sua"] },
    { id: "td-07", text: "영상 편집 (남희, 선용)", due: "2026-12-15", done: false, people: ["namhee", "sunyong"] },
    { id: "td-08", text: "홍보영상 (베스티 연애의 조건, 체포하겠어, 촛불, 손가락 움직이면서, 동그라미 위에 손가락 올려주세요)", due: "2026-12-10", done: false, people: ["all"] },
    { id: "td-09", text: "1부 준비물 챙기기: 큐카드, 찬기 PPT, 토크레이션 PPT (초중고 전부)", due: "", done: false, people: ["all"] },
    { id: "td-10", text: "1부 복장 맞추기: 오프닝 어릴 때 옷, 초등 시절 옷, 중등 명령하지마라 옷, 고등 춘추교복", due: "", done: false, people: ["all"] },
    { id: "td-11", text: "2부 준비물 챙기기: 보면대, 악보, 파일철 (복장은 교복)", due: "", done: false, people: ["all"] }
  ],

  /* 회의록 정리본 — 2026-12-10 회의 메모(사진 3장)를 옮긴 것.
     groups 항목: items(목록) / ordered(번호 목록) / quiz(진진가: who + items) */
  program: {
    updated: "12/10 회의록",
    sections: [
      {
        title: "1부",
        note: "한 학년씩 진급하는 컨셉",
        groups: [
          {
            head: "준비물",
            items: ["큐카드", "찬기 PPT", "토크레이션 PPT (초중고 전부 필요)"]
          },
          {
            head: "순서",
            ordered: true,
            items: [
              "오프닝 무대 (등장노래: 잘부탁드립니다, 어릴 때 사진 / 춤: 귀순 / 복장: 어릴 때 입었던 옷)",
              "고3 다같이 인사",
              "코너 소개 (사회자: 진우)",
              "코너",
              "코너 마무리 및 소감발표 (발표자: 진우)"
            ]
          },
          {
            head: "초등",
            items: [
              "MC: 수아, 남희, 지원",
              "코너: 남희, 진우, 지원의 초등학교 시절 기록 (일기장, 그림 등)",
              "복장: 초등학교 시절 옷 (최대한 비슷하게)"
            ]
          },
          {
            head: "중등",
            items: [
              "MC: 태희, 선용, 강용",
              "코너: 시연, 호영, 태희의 중학교 때 에피소드 누구지 맞추기 (3~5개)",
              "복장: 명령하지마라 옷"
            ]
          },
          {
            head: "고등",
            items: [
              "MC: 시연, 진우, 호영",
              "코너: 수아, 선용, 강용의 진진가",
              "복장: 고등학교 춘추교복"
            ]
          },
          {
            head: "고등 코너 퀴즈 (진진가)",
            quiz: [
              {
                who: "선용",
                items: [
                  "선용이는 흰머리가 자주 나서 한달에 한번 새치염색을 한다(구라)",
                  "선용이는 튀김을 튀겨본적이 없다(진실)",
                  "선용이는 진우 데타로 공연을 나간적 있다(진실)",
                  "선용이는 학교 사물함에 자담치킨 광고를 붙였다(진실)",
                  "선용이는 컴퓨터공학과를 썼다(진실)",
                  "선용이는 기타를 잘 친다(구라)"
                ]
              },
              {
                who: "강용",
                items: [
                  "강용이의 발은 진우의 발보다 작다(진실)3",
                  "강용이는 곱슬머리를 하고 다닌적이 있다(진실)0",
                  "강용이는 대학을 실용음악과를 썼다(구라)5",
                  "강용이는 패션 안경을 쓰고 다닌다(구라)3",
                  "강용이는 기타를 배운적이 있다(진실)",
                  "강용이는 학생회 생활을 거의 고3때 시작했다(진실)3"
                ]
              },
              {
                who: "수아",
                items: [
                  "수아는 인스타그램 계정이 5개 이상이다(진실)7",
                  "수아는 어릴때 언니뻘을 믿고 친구들을 막대한적이 있다(구라)6",
                  "수아는 지금도 초딩시절 취미 슬라임을 즐긴다(진실)5",
                  "수아는 다룰 수 있는 악기가 3개 이상이다(진실)3",
                  "수아는 방송부 엔지니어다(구라)7",
                  "수아는 열심히 B파트를 짜고 선용이한테 뺏긴적이 있다(진실)5",
                  "수아는 볼링 160점 이상이 나온적이 있다(진실)3",
                  "수아는 학생회 여학생들 중에 키가 큰편에 속한다(진실)5"
                ]
              }
            ]
          },
          {
            head: "쉬는시간",
            items: ["어릴 적 사진 영상 (잔잔한 피아노 브금)", "3~5분"]
          }
        ]
      },
      {
        title: "2부",
        note: "찬기 · 영상편지 · 합창",
        groups: [
          { head: "복장", items: ["교복"] },
          { head: "준비물", items: ["보면대, 악보, 파일철"] },
          {
            head: "순서",
            ordered: true,
            items: ["찬기", "영상편지", "합창 (KCM - 엄마야아빠 사랑해요)"]
          },
          {
            head: "노래 7곡",
            ordered: true,
            items: [
              "주와 같이 길 가는 것",
              "하나님은 너를 지키시는 자 (1절)",
              "기도 (하나님은 너를 지키시는 자 2절, 4 or 육성기도 4)",
              "이 시간 너의 마음속에 (1절)",
              "불을 내려주소서",
              "나로부터 시작되리",
              "일어나라 주의 백성 (엔콜)"
            ]
          },
          {
            head: "기도제목",
            items: [
              "고3 관련 (신앙을 놓치 않고 지킬 수 있도록 기도)",
              "전체적인 면 (속초교회, 흐름)",
              "신앙적인 면 (속초교회, 은중)"
            ]
          },
          {
            head: "역할",
            items: ["사회자: 남희", "싱어: 그 외 고3", "반주자: 고민서, 오지우"]
          }
        ]
      }
    ]
  },

  notice: "12/10 회의록 기준으로 일정과 할 일을 전부 새로 정리했어요."
};
