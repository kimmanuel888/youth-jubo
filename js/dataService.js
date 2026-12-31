// Firebase 프로젝트 설정
const firebaseConfig = {
  apiKey: "AIzaSyDrEsOaQD2jsmz2gv74UOrucOdmUcv50Hk",
  authDomain: "youth-jubo.firebaseapp.com",
  projectId: "youth-jubo",
  storageBucket: "youth-jubo.firebasestorage.app",
  messagingSenderId: "933771124549",
  appId: "1:933771124549:web:47c33ff20ced50d3ee282c"
};

firebase.initializeApp(firebaseConfig);
const db = firebase.firestore();

const STORAGE_PREFIX = 'youth_jubo_';
// PHOTOS는 별도 컬렉션(jubo_photos)으로 관리하므로 여기서 제외
const PUBLIC_KEYS = ['META', 'WORSHIP', 'NEWS', 'EVENTS', 'PRAYERS', 'FAMILY', 'BIRTHDAYS'];

const DEFAULT_DATA = {
  META: {
    title: '말씀, 알고_리브',
    date: '2026년 12월 31일',
    worshipTheme: '말씀으로 살아가자',
    weeklyVerse: '너는 마음을 다하여 여호와를 신뢰하고 네 명철을 의지하지 말라',
    weeklyVerseRef: '잠 3:5'
  },
  WORSHIP: [
    { id: 1, order: 1, title: '여는찬양', content: '', leader: '헤븐보이스' },
    { id: 2, order: 2, title: '기원', content: '', leader: '인도자' },
    { id: 3, order: 3, title: '사도신경', content: '', leader: '다같이' },
    { id: 4, order: 4, title: '영광찬양', content: '', leader: '다같이' },
    { id: 5, order: 5, title: '성경봉독', content: '마 13:12', leader: '인도자' },
    { id: 6, order: 6, title: '말씀선포', content: '말씀을 선포하라', leader: '이진희 목사' },
    { id: 7, order: 7, title: '설교후 기도', content: '', leader: '다같이' },
    { id: 8, order: 8, title: '봉헌기도', content: '', leader: '인도자' },
    { id: 9, order: 9, title: '광고', content: '', leader: '인도자' },
    { id: 10, order: 10, title: '축도', content: '', leader: '이진희 목사' }
  ],
  NEWS: [],
  EVENTS: [],
  PRAYERS: [],
  PHOTOS: [],
  FAMILY: [],
  BIRTHDAYS: [],
  SUGGESTIONS: []
};

const DataService = {
  cache: {},
  suggestionsUnsub: null,

  init() {
    Object.keys(DEFAULT_DATA).forEach((key) => {
      try {
        const local = localStorage.getItem(STORAGE_PREFIX + key);
        this.cache[key] = local ? JSON.parse(local) : DEFAULT_DATA[key];
      } catch {
        this.cache[key] = DEFAULT_DATA[key];
      }
    });

    // 공개 주보 항목 실시간 구독
    PUBLIC_KEYS.forEach((key) => {
      db.collection('jubo').doc(key).onSnapshot((doc) => {
        if (doc.exists && doc.data().value !== undefined) {
          this.cache[key] = doc.data().value;
          localStorage.setItem(STORAGE_PREFIX + key, JSON.stringify(this.cache[key]));
          if (typeof updateHeaderInfo === 'function') updateHeaderInfo();
          if (typeof renderCurrentTabContent === 'function') renderCurrentTabContent();
        }
      }, (err) => {
        console.warn(`[Firestore 읽기 오류: ${key}]`, err);
      });
    });

    // 사진첩 전용 컬렉션(jubo_photos) 실시간 구독 (1장 = 1문서)
    db.collection('jubo_photos')
      .orderBy('createdAt', 'desc')
      .onSnapshot((snapshot) => {
        const list = snapshot.docs.map((doc) => ({
          docId: doc.id,
          ...doc.data()
        }));
        this.cache.PHOTOS = list;
        if (typeof currentSubView !== 'undefined' && currentSubView === 'gallery') {
          if (typeof openPhotoGallery === 'function') openPhotoGallery();
        }
      }, (err) => {
        console.warn('[사진첩 읽기 오류]', err);
      });
  },

  // 관리자 로그인 후에만 비공개 건의함 실시간 구독
  subscribeSuggestions() {
    if (this.suggestionsUnsub) this.suggestionsUnsub();
    this.suggestionsUnsub = db.collection('jubo').doc('SUGGESTIONS').onSnapshot((doc) => {
      if (doc.exists && doc.data().value !== undefined) {
        this.cache.SUGGESTIONS = doc.data().value;
        localStorage.setItem(STORAGE_PREFIX + 'SUGGESTIONS', JSON.stringify(this.cache.SUGGESTIONS));
        if (typeof currentSubView !== 'undefined' && currentSubView === 'suggestion') {
          if (typeof openSuggestionModal === 'function') openSuggestionModal();
        }
      }
    }, (err) => {
      console.warn('[건의함 읽기 오류]', err);
    });
  },

  get(key) {
    if (this.cache[key] !== undefined) return this.cache[key];
    return DEFAULT_DATA[key];
  },

  save(key, value) {
    this.cache[key] = value;
    localStorage.setItem(STORAGE_PREFIX + key, JSON.stringify(value));
    db.collection('jubo').doc(key).set({
      value,
      updatedAt: firebase.firestore.FieldValue.serverTimestamp()
    }).catch((err) => {
      console.error(`[Firestore 저장 오류: ${key}]`, err);
      alert('저장에 실패했습니다. 관리자 로그인 상태 또는 네트워크를 확인해 주세요.');
    });
  },

  // 사진 1장씩 별도 문서로 저장
  addPhoto(photo) {
    const docId = String(photo.id);
    return db.collection('jubo_photos').doc(docId).set({
      id: photo.id,
      title: photo.title,
      date: photo.date,
      url: photo.url,
      createdAt: photo.id
    });
  },

  // 사진 1장씩 삭제
  deletePhoto(id) {
    return db.collection('jubo_photos').doc(String(id)).delete();
  },

  getBirthdaysByMonth(month) {
    return (this.get('BIRTHDAYS') || []).filter((b) => Number(b.month) === Number(month));
  },

  resetToDefault() {
    if (!confirm('모든 데이터를 기본값으로 초기화할까요?')) return;
    Object.keys(DEFAULT_DATA).forEach((key) => {
      if (key !== 'PHOTOS') this.save(key, DEFAULT_DATA[key]);
    });
  }
};

DataService.init();