// 기존 스태프앱 서버 주소 (Apps Script 웹앱 URL, …/exec 로 끝남).
// 비워 두면 "체험 모드": 준비/데이터 폴더의 내보내기 자료를 읽고, 바꾼 내용은 이 기기에만 저장됩니다.
// 주소를 넣으면 팀 비밀번호로 로그인해서 실제 구글 시트를 읽고 씁니다.
self.FCHW_API = 'https://script.google.com/macros/s/AKfycbzKmvj0ZondVwaHzPcCvqkFkfleDP1wTUxxucz50PEQKItxkYaiuFKKXNANWr8HHJAo/exec';

// 푸시 알림(Firebase 웹 앱) 설정. null 이면 알림 기능이 꺼집니다.
// Firebase 콘솔 → 프로젝트 설정 → 내 앱(웹) 의 firebaseConfig 와, 클라우드 메시징 → 웹 푸시 인증서의 키 쌍(vapidKey)을 넣습니다.
self.FCHW_FIREBASE = {
  vapidKey: 'BKY0_kFhTegnlnyG2jJXD5WYrWKMVD-f235OgAWOPzGLFNpTHhbDfK5UcnwOl4axn_51QE_LGvaB8N07NwMGMGk',
  config: {
    apiKey: 'AIzaSyCmEtOd21MX7-8Sbk8t2l06hRgOQen66U0',
    authDomain: 'fchw-staff.firebaseapp.com',
    projectId: 'fchw-staff',
    storageBucket: 'fchw-staff.firebasestorage.app',
    messagingSenderId: '834778016783',
    appId: '1:834778016783:web:81781441134b94823e477a'
  }
};
// 예) self.FCHW_FIREBASE = { vapidKey: 'B…', config: { apiKey: '…', projectId: '…', messagingSenderId: '…', appId: '…' } };

// 경기장 주소 자동 찾기용 카카오 JavaScript 키 (선택). 비워 두면 무료 지도(오픈스트리트맵)로 찾습니다 — 학교는 잘 나오지만 운동장·축구장은 못 찾는 곳이 많아요.
// developers.kakao.com → 내 애플리케이션 → 앱 키의 "JavaScript 키"를 넣고, 플랫폼 → Web 에 이 앱 주소를 등록합니다.
self.FCHW_KAKAO = 'f7b0ca2775fe90748751107e223db1b2';
