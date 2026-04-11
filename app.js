// ====== APP STATE & DATA ======
const appState = {
    isPremium: false,
    streakCounter: 0,
    learnedWordsList: [], 
    currentDeck: null,
    currentWordIndex: 0,
    deckWords: [],
    customDecks: {},  // Aşama 3: Kendi yarattığın paketler burada saklanacak
    wordStats: {}     // Aşama 2: SRS hafıza sürelerini burada takip ediyoruz
};

// --- YENİ: LOCAL STORAGE VERİ KAYIT MERKEZİ ---
function saveData() {
    const dataToSave = {
        streakCounter: appState.streakCounter,
        learnedWordsList: appState.learnedWordsList,
        customDecks: appState.customDecks,
        wordStats: appState.wordStats,
        mistakes: wordDB.mistakes, 
        isPremium: appState.isPremium
    };
    // Çevrimdışı (Offline) Yedeği
    localStorage.setItem('penguinLearnData', JSON.stringify(dataToSave));
    
    // YENİ: Firebase Cloud'a Eşitleme
    if(window.authService) {
        window.authService.saveUserData(dataToSave);
    }
}

function loadData() {
    const saved = localStorage.getItem('penguinLearnData');
    if(saved) {
        try {
            const data = JSON.parse(saved);
            applyState(data);
        } catch(e) { console.error("Kayıt Verisi Okunamadı"); }
    }
}

function applyState(data) {
    if(data.streakCounter) appState.streakCounter = data.streakCounter;
    if(data.learnedWordsList) appState.learnedWordsList = data.learnedWordsList;
    if(data.customDecks) appState.customDecks = data.customDecks;
    if(data.wordStats) appState.wordStats = data.wordStats;
    if(data.mistakes) wordDB.mistakes = data.mistakes; 
    if(data.isPremium !== undefined) appState.isPremium = data.isPremium;
}

function initDashboardUI() {
    document.getElementById('toefl-desc').innerText = `${wordDB.toefl ? wordDB.toefl.length : 0} Kelime`;
    document.getElementById('yds-desc').innerText = `${wordDB.yds ? wordDB.yds.length : 0} Kelime`;
    
    if(document.getElementById('business-desc')) {
        document.getElementById('business-desc').innerText = `${wordDB.business ? wordDB.business.length : 0} Kart (Kelime/Cümle)`;
    }
    if(document.getElementById('travel-desc')) {
        document.getElementById('travel-desc').innerText = `${wordDB.travel ? wordDB.travel.length : 0} Kart (Kelime/Cümle)`;
    }
    
    const mistakeEl = document.getElementById('mistake-count');
    if(mistakeEl && wordDB.mistakes) mistakeEl.innerText = `${wordDB.mistakes.length} Kelime`;
    
    const learnedEl = document.getElementById('learned-count');
    if(learnedEl && appState.learnedWordsList) learnedEl.innerText = `${appState.learnedWordsList.length} Kelime`;
    
    setTimeout(() => {
        if(app.renderCustomDecks) app.renderCustomDecks();
    }, 100);

    // YENİ: Premium Kilidi Görsel Kontrolleri
    const premiumBadge = document.getElementById('header-premium-btn');
    const emmaLock = document.getElementById('emma-lock');
    const customDeckLock = document.getElementById('custom-deck-lock');
    
    if(appState.isPremium) {
        if(premiumBadge) premiumBadge.style.display = 'none'; // Premium kullancıya satmıyoruz
        if(emmaLock) emmaLock.style.display = 'none';
        if(customDeckLock) customDeckLock.style.display = 'none';
    } else {
        if(premiumBadge) premiumBadge.style.display = 'flex';
        if(emmaLock) emmaLock.style.display = 'inline-block';
        if(customDeckLock) customDeckLock.style.display = 'inline-block';
    }
}

// YENİ: Firebase Oturum Takibi (App başlangıcı)
document.addEventListener('DOMContentLoaded', () => {
    setTimeout(() => {
        if(window.authService) {
            window.authService.onAuthStateChanged(async (user) => {
                if(user) {
                    // Kullanıcı Giriş Yaptıysa
                    document.getElementById('auth-screen').classList.remove('active');
                    document.getElementById('dashboard').classList.add('active');
                    
                    const profileP = document.querySelector('.user-profile');
                    if(profileP) profileP.innerHTML = `<i class="fa-solid fa-user-circle"></i> Merhaba, ${user.displayName || 'Ajan'}`;

                    // Cloud'dan veriyi çek
                    const cloudData = await window.authService.loadUserData();
                    if(cloudData && (cloudData.learnedWordsList || cloudData.streakCounter)) {
                        applyState(cloudData);
                    } else {
                        loadData(); // Cloud boşsa lokal yedeği kullan
                    }
                    initDashboardUI();
                } else {
                    // Kullanıcı Giriş Yapmadıysa Auth Ekranına At
                    document.getElementById('dashboard').classList.remove('active');
                    document.getElementById('auth-screen').classList.add('active');
                }
            });
        }
    }, 500); // SDK'nın yüklenmesini bekle
});

// ====== HELPER: TIK SESİ ÜRETİCİ ======
function playTickSound() {
    try {
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        if (!AudioContext) return;
        const ctx = new AudioContext();
        const osc = ctx.createOscillator();
        const gainNode = ctx.createGain();
        osc.connect(gainNode);
        gainNode.connect(ctx.destination);
        osc.type = 'sine';
        osc.frequency.setValueAtTime(800, ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(1500, ctx.currentTime + 0.1);
        gainNode.gain.setValueAtTime(0.5, ctx.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.1);
        osc.start(ctx.currentTime);
        osc.stop(ctx.currentTime + 0.1);
    } catch(e) {}
}

const app = {
    // --- PREMIUM MODEL VE SHOPİER SİMÜLASYONU ---
    showPremiumModal: function() {
        document.getElementById('premium-modal').classList.add('active');
    },

    closePremiumModal: function() {
        document.getElementById('premium-modal').classList.remove('active');
    },

    purchasePremiumTest: function() {
        // Gerçekte burada Shopier Linkine yönlendirecek:
        // window.location.href = "https://shopier.com/urunun-linki";
        
        // BAŞARILI ÖDEME SENARYOSU (Shopier Webhook mantığı):
        appState.isPremium = true;
        saveData(); // Buluta kaydet, diğer cihazlarında da Premium kalsın!
        
        alert("🎉 Ödeme Başarılı! Premium üyeliğiniz aktifleştirildi. Tüm kilitler açıldı!");
        this.closePremiumModal();
        initDashboardUI(); // Kilitleri UI'dan sil
    },

    // --- AUTHENTICATION (KAYIT SİSTEMİ) YÖNETİMİ ---
    switchAuthMode: function(mode) {
        if(mode === 'login') {
            document.getElementById('login-form-box').style.display = 'flex';
            document.getElementById('register-form-box').style.display = 'none';
        } else {
            document.getElementById('login-form-box').style.display = 'none';
            document.getElementById('register-form-box').style.display = 'flex';
        }
    },

    loginUser: async function() {
        const email = document.getElementById('login-email').value;
        const pass = document.getElementById('login-pwd').value;
        const btn = document.getElementById('btn-login');
        if(!email || !pass) return alert("Lütfen boş alan bırakmayın.");
        
        btn.innerHTML = 'Bekleniyor... <i class="fa-solid fa-spinner fa-spin"></i>';
        const res = await window.authService.login(email, pass);
        btn.innerHTML = 'Giriş Yap <i class="fa-solid fa-arrow-right"></i>';
        
        if(!res.success) alert("Giriş başarısız: Şifreniz veya e-postanız yanlış olabilir.");
    },

    registerUser: async function() {
        const name = document.getElementById('reg-name').value;
        const email = document.getElementById('reg-email').value;
        const pass = document.getElementById('reg-pwd').value;
        const btn = document.getElementById('btn-register');
        if(!name || !email || !pass) return alert("Lütfen tüm alanları doldurun.");
        if(pass.length < 6) return alert("Şifre en az 6 karakter olmalıdır.");

        btn.innerHTML = 'Hesap Açılıyor... <i class="fa-solid fa-spinner fa-spin"></i>';
        const res = await window.authService.register(email, pass, name);
        btn.innerHTML = 'Kayıt Ol & Başla <i class="fa-solid fa-user-plus"></i>';
        
        if(!res.success) alert("Kayıt başarısız: Bu e-posta zaten kullanımda olabilir.");
    },

    startReview: function(deckName) {
        // Eğer paket custom deck ise wordDB'de olmayabilir, appState.customDecks içinden alınır
        let wordsSource = wordDB[deckName];
        if(!wordsSource && appState.customDecks[deckName]) {
            wordsSource = appState.customDecks[deckName].words;
        }

        if(deckName === 'mistakes' && (!wordDB.mistakes || wordDB.mistakes.length === 0)) {
            alert("Hata kutun şu an tamamen boş! Kusursuz gidiyorsun. 🐧");
            return;
        }
        
        if(!wordsSource || wordsSource.length === 0) {
            alert("Bu paket şu an tamamen boş! Karma teste başlamak için önce 'Kalem' ikonuna basıp içine kendi kelimelerini girmelisin. 🐧");
            return;
        }

        appState.currentDeck = deckName;
        
        // --- YENİ: SRS (Aralıklı Tekrar) Akıllı Dizilim Zekası ---
        // Rastgele dizerken, arka planda hafıza modülü saniye saniye kontrol eder. 
        // Vakti gelmiş (unutulmaya yüz tutmuş) kelimeleri EN ÖNE alır. Vakti gelmeyenleri rastgele karıştırır.
        const allWords = [...wordsSource];
        const now = Date.now();
        
        allWords.sort((a, b) => {
            let statA = appState.wordStats[a.word] || { nextReview: 0 };
            let statB = appState.wordStats[b.word] || { nextReview: 0 };
            
            let isAdue = statA.nextReview <= now;
            let isBdue = statB.nextReview <= now;
            
            if(isAdue && !isBdue) return -1; // Vakti gelen öne geçer
            if(!isAdue && isBdue) return 1;
            return Math.random() - 0.5; // Kalanlar homojen karıştırılır (Karmaşık Şekilde Sorma Mantığı)
        });

        appState.deckWords = allWords; 
        appState.currentWordIndex = 0;
        appState.streakCounter = 0; 
        
        document.getElementById('dashboard').classList.remove('active');
        document.getElementById('review-screen').classList.add('active');
        
        this.loadCard();
    },

    createNewDeckModal: function() {
        if(!appState.isPremium) {
            this.showPremiumModal();
            return;
        }

        document.getElementById('new-deck-name').value = "";
        document.getElementById('create-deck-modal').classList.add('active');
    },
    
    closeCreateDeckModal: function() {
        document.getElementById('create-deck-modal').classList.remove('active');
    },
    
    saveNewDeck: function() {
        const name = document.getElementById('new-deck-name').value.trim();
        if(!name) return alert("Lütfen pakete bir isim verin!");
        
        const key = "custom_" + Date.now();
        if(!appState.customDecks) appState.customDecks = {};
        
        appState.customDecks[key] = {
            id: key,
            name: name,
            words: []
        };
        saveData(); // <--- LOCALSTORAGE: PAKET YARATILINCA KAYDET
        this.closeCreateDeckModal();
        this.renderCustomDecks(); 
    },

    renderCustomDecks: function() {
        const list = document.getElementById('deck-list-container');
        if(!list) return;
        
        const existing = list.querySelectorAll('.custom-deck-card');
        existing.forEach(el => el.remove());

        if(!appState.customDecks) return;
        
        Object.values(appState.customDecks).forEach(deck => {
            const newDiv = document.createElement('div');
            newDiv.className = 'deck-card toefl-deck custom-deck-card';
            newDiv.style.borderStyle = 'dashed'; 
            newDiv.style.borderColor = 'rgba(255,255,255, 0.4)';
            newDiv.innerHTML = `
                <div class="deck-info" onclick="app.startReview('${deck.id}')" title="Karma Testi Başlat">
                    <h3>${deck.name}</h3>
                    <p>${deck.words.length} Kelime Eklendi</p>
                </div>
                <div style="display:flex; gap:10px;">
                    <button class="play-btn" style="background:#ff4444; border-radius:8px;" onclick="event.stopPropagation(); app.deleteCustomDeck('${deck.id}')" title="Tüm Paketi Sil"><i class="fa-solid fa-trash"></i></button>
                    <button class="play-btn" style="background:#58a6ff; border-radius:8px;" onclick="event.stopPropagation(); app.openManageDeckModal('${deck.id}')" title="Kelime Ekle / Düzenle"><i class="fa-solid fa-pen"></i></button>
                    <button class="play-btn" style="background:#2ea043; border-radius:50%;" onclick="event.stopPropagation(); app.startReview('${deck.id}')" title="Kelimeleri Test Et"><i class="fa-solid fa-play"></i></button>
                </div>
            `;
            
            const createBtn = document.getElementById('create-deck-btn');
            if(createBtn) {
                list.insertBefore(newDiv, createBtn);
            } else {
                list.appendChild(newDiv);
            }
        });
    },

    deleteCustomDeck: function(deckId) {
        if(!confirm("Bu paketi ve içine yazdığınız TÜM KELİMELERİ tamamen silmek istediğinize emin misiniz? (Bu işlem geri alınamaz!)")) return;
        
        delete appState.customDecks[deckId];
        saveData(); 
        this.renderCustomDecks(); 
    },

    openManageDeckModal: function(deckId) {
        this.editingDeckId = deckId;
        const deck = appState.customDecks[deckId];
        document.getElementById('manage-deck-title').innerHTML = `<i class="fa-solid fa-pen"></i> ${deck.name}`;
        
        document.getElementById('cw-en').value = "";
        document.getElementById('cw-tr').value = "";
        document.getElementById('cw-ex').value = "";
        document.getElementById('cw-extr').value = "";
        
        this.refreshCustomWordsList();
        document.getElementById('manage-deck-modal').classList.add('active');
    },

    closeManageDeckModal: function() {
        document.getElementById('manage-deck-modal').classList.remove('active');
        this.renderCustomDecks(); // Güncel kelime sayısını yansıt
    },

    addWordToCustomDeck: function() {
        if(!this.editingDeckId) return;
        
        const en = document.getElementById('cw-en').value.trim();
        const tr = document.getElementById('cw-tr').value.trim();
        const ex = document.getElementById('cw-ex').value.trim();
        const extr = document.getElementById('cw-extr').value.trim();
        
        if(!en || !tr) return alert("İngilizce kelimeyi ve Türkçe anlamını girmek zorunludur!");
        
        const deck = appState.customDecks[this.editingDeckId];
        deck.words.push({
            id: "cw_" + Date.now(),
            word: en,
            translation: tr,
            phonetic: "Özel Kelime",
            example: ex || "Örnek cümle eklenmedi.",
            exTranslation: extr || "Çeviri eklenmedi."
        });
        
        saveData(); // <--- LOCALSTORAGE: KELİME EKLENDİĞİ AN KAYDET
        
        document.getElementById('cw-en').value = "";
        document.getElementById('cw-tr').value = "";
        document.getElementById('cw-ex').value = "";
        document.getElementById('cw-extr').value = "";
        this.refreshCustomWordsList();
    },

    refreshCustomWordsList: function() {
        const listDiv = document.getElementById('custom-words-list');
        listDiv.innerHTML = "";
        const deck = appState.customDecks[this.editingDeckId];
        
        if(!deck.words || deck.words.length === 0) {
            listDiv.innerHTML = "<p style='color:#aaa; font-size:0.9rem;'>İçi tamamen boş. İlk kelimeyi hemen yukarıdan ekle!</p>";
            return;
        }
        
        deck.words.forEach(w => {
            const item = document.createElement('div');
            item.style.background = "rgba(0,0,0,0.3)";
            item.style.padding = "10px";
            item.style.borderRadius = "8px";
            item.style.marginBottom = "5px";
            item.style.display = "flex";
            item.style.justifyContent = "space-between";
            item.style.alignItems = "center";
            
            item.innerHTML = `
                <div>
                    <h4 style="margin:0; font-size:1rem; color:#58a6ff;">${w.word}</h4>
                    <span style="font-size:0.8rem; color:#ccc;">${w.translation}</span>
                </div>
                <button onclick="app.deleteCustomWord('${w.id}')" style="background:transparent; border:none; color:#ff4444; font-size:1.2rem; cursor:pointer;"><i class="fa-solid fa-trash"></i></button>
            `;
            listDiv.appendChild(item);
        });
    },

    deleteCustomWord: function(wordId) {
        if(!confirm("Kendi paketinize eklediğiniz bu kelimeyi temelli silmek istediğinize emin misiniz?")) return;
        
        const deck = appState.customDecks[this.editingDeckId];
        deck.words = deck.words.filter(w => w.id !== wordId);
        saveData(); // <--- LOCALSTORAGE: SİLİNDİĞİ AN KAYDET
        this.refreshCustomWordsList();
    },
    
    goHome: function() {
        document.getElementById('word-image').src = ""; // Temizle
        
        document.getElementById('review-screen').classList.remove('active');
        document.getElementById('dashboard').classList.add('active');
    },

    loadCard: function() {
        if (appState.currentWordIndex >= appState.deckWords.length) {
            alert("Harika! Bu paketteki tüm kelimeleri bitirdin. 🏆");
            if(appState.currentDeck === 'mistakes') {
                wordDB.mistakes = []; 
                document.getElementById('mistake-count').innerText = "0 Kelime";
            }
            return this.goHome();
        }

        const word = appState.deckWords[appState.currentWordIndex];
        
        document.getElementById('flashcard').classList.remove('flipped');
        document.getElementById('action-buttons').classList.remove('active');
        document.getElementById('flip-action').style.display = 'flex';
        
        document.getElementById('word-front').innerText = word.word;
        document.querySelector('.front .phonetic').innerText = word.phonetic;
        
        document.getElementById('word-back').innerText = word.word;
        document.querySelector('.translation-box').innerText = word.translation;
        document.getElementById('ex-sentence').innerHTML = word.example;
        document.getElementById('ex-trans').innerText = word.exTranslation;
        
        const progress = ((appState.currentWordIndex) / appState.deckWords.length) * 100;
        document.getElementById('progress-fill').style.width = `${progress}%`;

        // === %100 GERÇEK VE GÜVENİLİR TENOR GIF ENTEGRASYONU ===
        // Yapay zeka resimleri çok yavaş yüklendiği için siyah ekran veriyordu.
        // Bu yüzden Dünya'nın en büyük GİF arşivi olan Tenor'u bağladım.
        // Artık kelimenin bağlamıyla %100 uyuşan film GIF sahneleri anında (ms) yüklenecek!
        const imgEl = document.getElementById('word-image');
        imgEl.src = ""; // Önceki resmi gizle (beklerken temiz dursun)
        
        // Eşsesli ve yanlış anlaşılan kelimelerin Tenor aramalarını düzeltme motoru
        const queryOverrides = {
            "Brief": "short quick time",
            "Conceive": "invent idea",
            "Explicit": "clear obvious",
            "Uniform": "identical same",
            "Yield": "crop harvest",
            "Penetrate": "break through",
            "Extract": "pulling out",
            "Exploit": "take advantage",
            "Maintain": "keep going",
            "Period": "time clock",
            "Vanish": "disappear magic",
            "Monitor": "watching observing",
            "Demonstrate": "explain show",
            "Attribute": "giving credit",
            "Incorporate": "combine together",
            "Isolate": "alone lonely",
            "Identify": "recognize face",
            "Discrete": "separate individual",
            "Acquisition": "buying getting"
        };

        const searchTerm = queryOverrides[word.word] || word.word;
        
        // Tenor API üzerinden katı Aile Filtresi
        const tenorUrl = `https://g.tenor.com/v1/search?q=${encodeURIComponent(searchTerm)}&key=LIVDSRZULELA&limit=1&contentfilter=high`;
        
        fetch(tenorUrl)
            .then(res => res.json())
            .then(data => {
                if(data.results && data.results.length > 0) {
                    imgEl.src = data.results[0].media[0].gif.url;
                } else {
                    imgEl.src = "https://via.placeholder.com/800x450?text=Gorsel+Bulunamadi";
                }
            })
            .catch(err => console.log("GIF Çekilemedi", err));
        
        // Seslendirme Motoru - Anında net bir şekilde okuyacak
        this.playAudio(word.word);
    },

    flipCard: function() {
        document.getElementById('flashcard').classList.add('flipped');
        document.getElementById('flip-action').style.display = 'none';
        document.getElementById('action-buttons').classList.add('active');
    },

    markAnswer: function(isCorrect) {
        const currentWord = appState.deckWords[appState.currentWordIndex];
        const wordId = currentWord.word;

        // SRS Mantığını Başlat (Eğer kelimenin daha önce kaydı yoksa sıfırdan oluştur)
        if(!appState.wordStats[wordId]) {
            appState.wordStats[wordId] = { interval: 1, nextReview: 0 }; // 1 günlük başlangıç aralığı
        }
        let stat = appState.wordStats[wordId];

        if (isCorrect) {
            playTickSound();
            this.fireConfetti();
            
            // SRS BİLİMSEL ARALIK: Doğru bilirse hatırlama süresini 2 katına çıkar ve hafızaya o gün sorulmak üzere kaydet
            stat.interval = (stat.interval === 0) ? 1 : stat.interval * 2;
            stat.nextReview = Date.now() + (stat.interval * 24 * 60 * 60 * 1000); 
            
            // Listeyi güncelle ve kaydet
            if (!appState.learnedWordsList.some(w => w.word === currentWord.word)) {
                appState.learnedWordsList.push(currentWord);
            }
            document.getElementById('learned-count').innerText = `${appState.learnedWordsList.length} Kelime`;
            
            // Eğer bildiği kelime "mistakes" paketindeyse başarılı olduğu için o ceza paketinden kurtulur
            if(appState.currentDeck === 'mistakes') {
                wordDB.mistakes = wordDB.mistakes.filter(w => w.word !== currentWord.word);
                document.getElementById('mistake-count').innerText = `${wordDB.mistakes.length} Kelime`;
            }

            appState.streakCounter++;
            saveData(); 
            
        } else {
            // SRS CEZASI: Yanlış yaparsa interval sıfırlanır ve hafızayı tazelemek için geri atar.
            stat.interval = 0;
            stat.nextReview = Date.now() + (10 * 60 * 1000); 
            
            appState.streakCounter = 0; 
            
            if(appState.currentDeck !== 'mistakes') {
                const alreadyMistake = wordDB.mistakes.find(w => w.word === currentWord.word);
                if(!alreadyMistake) {
                    wordDB.mistakes.push(currentWord);
                    document.getElementById('mistake-count').innerText = `${wordDB.mistakes.length} Kelime`;
                }
                appState.deckWords.push(currentWord); 
            } else {
                appState.deckWords.push(currentWord);
            }
            
            saveData(); 
        }
        
        appState.currentWordIndex++;
        
        // --- YENİ TINDER SWIPE (UX) EFEKTİ ---
        const cardEl = document.getElementById('flashcard');
        if (isCorrect) {
            cardEl.classList.add('swipe-right');
        } else {
            cardEl.classList.add('swipe-left');
        }

        // Eğer 5'li Kombo (Streak) varsa Modal açılacak
        if(isCorrect && appState.streakCounter > 0 && appState.streakCounter % 5 === 0) {
            setTimeout(() => {
                cardEl.classList.remove('swipe-right', 'swipe-left');
                this.showStreakModal(appState.streakCounter);
            }, 600);
            return; 
        }

        // Kombo yoksa 500ms (Swipe bitiş süresi) bekleyip yeni kartı çek
        setTimeout(() => {
            cardEl.classList.remove('swipe-right', 'swipe-left');
            this.loadCard();
        }, 500); 
    },

    playAudio: function(text) {
        if (!text) {
            // Butona manuel basıldığında text boş gelecektir, bu durumda aktif kelimeyi bulur
            text = appState.deckWords[appState.currentWordIndex].word;
        }
        if (!('speechSynthesis' in window)) return;
        
        // Üst üste çok fazla basılırsa eski sesi kesip baştan okuması için spama karşı sıfırlama:
        window.speechSynthesis.cancel();
        
        const msg = new SpeechSynthesisUtterance(text);
        msg.lang = 'en-US';
        // Kelimenin anlaşılır olması için yavaşlatıldı
        msg.rate = 0.75; 
        window.speechSynthesis.speak(msg);
    },

    // ===== MODALS & POPUPS =====

    showStreakModal: function(count) {
        const msgs = [
            "İşte bu! Üst üste kelimeleri ezip geçiyorsun. Harika bir ivme yakaladın! 🐧🚀",
            "Mükemmelsin! Böyle devam edersen İngilizce senin için çok kolay olacak. Hadi hız kesmeden devam edelim! 🏆"
        ];
        document.getElementById('streak-msg').innerText = msgs[Math.floor(Math.random()*msgs.length)];
        document.getElementById('streak-modal').classList.add('active');
    },

    closeStreakModal: function() {
        document.getElementById('streak-modal').classList.remove('active');
        this.loadCard(); 
    },

    showLearnedWords: function() {
        if(appState.learnedWordsList.length === 0) {
            alert("Henüz öğrenilen kelimeniz yok. Paketi çözmeye başlayın!");
            return;
        }
        
        const listDiv = document.getElementById('learned-list');
        listDiv.innerHTML = "";
        
        appState.learnedWordsList.forEach(w => {
            listDiv.innerHTML += `
                <div class="learned-item">
                    <h4>${w.word}</h4>
                    <p>${w.translation}</p>
                </div>
            `;
        });
        
        document.getElementById('learned-modal').classList.add('active');
    },

    closeLearnedModal: function() {
        document.getElementById('learned-modal').classList.remove('active');
    },
    
    // Konfeti 
    fireConfetti: function() {
        const canvas = document.getElementById('confetti-canvas');
        const ctx = canvas.getContext('2d');
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
        const pieces = [];
        for (let i = 0; i < 70; i++) {
            pieces.push({
                x: canvas.width / 2,
                y: canvas.height / 2,
                vx: (Math.random() - 0.5) * 25,
                vy: (Math.random() - 1) * 20 - 5,
                size: Math.random() * 12 + 6,
                color: `hsl(${Math.random() * 360}, 100%, 50%)`
            });
        }
        function animate() {
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            let active = false;
            pieces.forEach(p => {
                p.x += p.vx; p.y += p.vy; p.vy += 0.5; 
                if (p.y < canvas.height) active = true;
                ctx.fillStyle = p.color;
                ctx.beginPath();
                ctx.arc(p.x, p.y, p.size / 2, 0, Math.PI * 2);
                ctx.fill();
            });
            if (active) requestAnimationFrame(animate);
            else ctx.clearRect(0, 0, canvas.width, canvas.height);
        }
        animate();
    },

    // ===== YENİ: SPEAKING PRACTICE (SOHBET & AI ÖĞRETMEN) =====
    
    setLevel: function(level) {
        this.currentLevel = level;

        // Buton görselini güncelle
        document.querySelectorAll('.level-btn').forEach(btn => btn.classList.remove('active-level'));
        document.getElementById('btn-' + level).classList.add('active-level');

        // Konu önerilerini güncelle
        this.renderTopicSuggestions(level);

        // Sohbeti sıfırla, yeni seviyeye göre başlat
        this.chatHistory = [];
        const chatBox = document.getElementById('chat-box');
        chatBox.innerHTML = '';

        const openingMessages = {
            beginner: "Hello! 😊 I'm Emma, your English teacher! Don't worry, we will go slowly together. Everything will be very simple! Can you tell me your name?",
            intermediate: "Hey there! 👋 I'm Emma! Great to see you're stepping up your English practice. Let's have a real conversation today! What have you been up to lately?",
            advanced: "Hello! I'm Emma. I love working with advanced learners — we can really dig deep into language today! What topics are you passionate about discussing?"
        };

        const msg = openingMessages[level];
        this.chatHistory.push({ role: 'teacher', content: msg });
        this.addTeacherMessage(msg, false);
    },

    renderTopicSuggestions: function(level) {
        const topics = {
            beginner: [
                "My family 👨👩👧", "My hobbies 🎨", "Food I like 🍕",
                "My city 🏙️", "Daily routine ⏰", "Colors & numbers 🔢"
            ],
            intermediate: [
                "Travel experiences ✈️", "Movies & series 🎬", "Social media 📱",
                "Career goals 💼", "Sports & fitness 💪", "Music taste 🎵"
            ],
            advanced: [
                "Climate change 🌍", "AI & future 🤖", "Psychology 🧠",
                "Philosophy 💭", "Global politics 🗺️", "Art & culture 🎭"
            ]
        };

        const container = document.getElementById('topic-suggestions');
        container.innerHTML = '';

        topics[level].forEach(topic => {
            const chip = document.createElement('div');
            chip.className = 'topic-chip';
            chip.innerText = topic;
            chip.onclick = () => {
                const topicName = topic.replace(/[^\w\s]/gi, '').trim();
                this.addUserMessage("Let's talk about: " + topicName);
                this.sendToAI("I want to talk about: " + topicName);
            };
            container.appendChild(chip);
        });
    },

    startSpeakingPractice: function() {
        if(!appState.isPremium) {
            this.showPremiumModal();
            return;
        }

        document.getElementById('dashboard').classList.remove('active');
        document.getElementById('speaking-screen').classList.add('active');
        
        // --- YENİ: SOHBET HAFIZASI (Context) ---
        // Yapay Zekanın bir önceki konuştuklarınızı hatırlaması ve gerçekçi bir insan gibi konuyu akışında sürdürebilmesi için hafıza oluşturuldu.
        if(!this.chatHistory) {
            this.chatHistory = [{ role: 'teacher', content: "Hello there! 😊 I'm Emma, your English conversation partner! I'm so happy you're here today. So let's get started — can you tell me a little bit about yourself?" }];
        }
        
        // Eğer sohbet yeni başlıyorsa, öğretmeni bir kez konuştur
        const chatBox = document.getElementById('chat-box');
        if(chatBox.children.length === 1) { 
            this.playAIResponseText("Hello there! I'm Emma, your English conversation partner! I'm so happy you're here today. So let's get started — can you tell me a little bit about yourself?");
        }
    },

    endSpeakingPractice: function() {
        if(this.recognition) {
            this.recognition.stop();
        }
        // Eğer AI konuşuyorsa ve ekrandan çıkılırsa sesi hemen kes
        if ('speechSynthesis' in window) {
            window.speechSynthesis.cancel();
        }
        document.getElementById('speaking-screen').classList.remove('active');
        document.getElementById('dashboard').classList.add('active');
    },

    toggleMic: function() {
        if(this.isListening) {
            // Kullanıcı bilerek mikrofona tekrar basıp sözünü tamamladığını belirtti:
            if(this.recognition) this.recognition.stop();
            // Not: stop() çalışınca sistemin kendi onend fonksiyonu otomatik tetiklenecek ve metni AI'ye yollayacak.
            return;
        }
        
        const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
        if(!SpeechRecognition) {
            alert("Maalesef tarayıcınız mikrofon özelliğini desteklemiyor. Google Chrome kullanmanızı öneririz.");
            return;
        }
        
        this.recognition = new SpeechRecognition();
        this.recognition.lang = 'en-US'; 
        
        // KRİTİK DEĞİŞİKLİK: Sessizlikte otomatik kapanmaması için Sürekli Dinleme aktif edildi
        this.recognition.continuous = true; 
        this.recognition.interimResults = false;
        
        // Tüm cümlelerin biriktiği ana değişken
        this.fullTranscript = "";
        
        this.recognition.onstart = () => {
            this.isListening = true;
            this.fullTranscript = "";
            document.getElementById('mic-btn').classList.add('listening');
            document.getElementById('mic-status').innerText = "🔴 Dinliyorum... Cümlen bitince mikrofona tekrar dokun!";
            window.speechSynthesis.cancel(); 
        };
        
        this.recognition.onresult = (event) => {
            // Sürekli dinleme modunda parça parça algılanan tüm güvenilir kelimeleri son cümleye ekle
            for (let i = event.resultIndex; i < event.results.length; i++) {
                if (event.results[i].isFinal) {
                    this.fullTranscript += event.results[i][0].transcript + " ";
                }
            }
        };
        
        this.recognition.onend = () => {
            this.isListening = false;
            document.getElementById('mic-btn').classList.remove('listening');
            
            const finalSpeech = this.fullTranscript.trim();
            // Eğer gerçekten bir şeyler söylendiyse (sessiz geçilmediyse) öğretmene gönder
            if (finalSpeech.length > 0) {
                this.addUserMessage(finalSpeech);
                this.sendToAI(finalSpeech); 
            } else {
                document.getElementById('mic-status').innerText = "Hiçbir şey söylemedin, tekrar dokun.";
            }
        };
        
        this.recognition.onerror = (e) => {
            this.isListening = false;
            document.getElementById('mic-btn').classList.remove('listening');
            if(e.error === 'not-allowed') {
                alert("Mikrofon izni engellendi! Lütfen tarayıcı kilit işaretinden izin verin.");
            } else {
                document.getElementById('mic-status').innerText = "Sesini tam algılayamadım, tıkla tekrar söyle.";
                console.error('Speech API Error:', e);
            }
        };
        
        this.recognition.start();
    },

    addUserMessage: function(text) {
        if(!this.chatHistory) this.chatHistory = [];
        this.chatHistory.push({ role: 'student', content: text });
        
        const box = document.getElementById('chat-box');
        const msgDiv = document.createElement('div');
        msgDiv.className = 'message user-msg';
        
        // Hata notunu mesaj balonunun altına koyabilmek için Wrapper oluşturuyoruz
        const wrapper = document.createElement('div');
        wrapper.className = 'msg-wrapper';
        wrapper.style.display = 'flex';
        wrapper.style.flexDirection = 'column';
        wrapper.style.alignItems = 'flex-end';
        wrapper.style.gap = '5px';
        
        wrapper.innerHTML = `<div class="msg-bubble">${text}</div>`;
        msgDiv.appendChild(wrapper);
        
        box.appendChild(msgDiv);
        box.scrollTop = box.scrollHeight; // Scroll'u en alta indirştir
        
        // Gramer ipucu dönerse buraya yazmak üzere hafızada tutuyoruz
        this.lastUserWrapper = wrapper;
    },

    addTeacherMessage: function(text, saveToHistory = true) {
        if(!this.chatHistory) this.chatHistory = [];
        if(saveToHistory) {
            this.chatHistory.push({ role: 'teacher', content: text });
        }
        
        const box = document.getElementById('chat-box');
        const msgDiv = document.createElement('div');
        msgDiv.className = 'message teacher-msg';
        
        // Çift tırnakları değiştirip onClick içinde bozmasını önlüyoruz (Kaçış işlemi)
        const cleanText = text.replace(/"/g, "'").replace(/\n/g, " ");
        
        msgDiv.innerHTML = `
            <img src="https://cdn-icons-png.flaticon.com/512/826/826955.png" class="teacher-avatar" />
            <div class="msg-bubble">
                ${text}
                <div class="tts-play-btn" onclick="app.playAIResponseText(\`${cleanText}\`)">
                    <i class="fa-solid fa-volume-high"></i>
                </div>
            </div>`;
            
        box.appendChild(msgDiv);
        box.scrollTop = box.scrollHeight;
        
        // Mesajı öğretmenin sesiyle oku
        this.playAIResponseText(text);
    },

    sendToAI: function(userText) {
        document.getElementById('mic-status').innerText = "Öğretmen yanıtlıyor, bekle...";
        
        const box = document.getElementById('chat-box');
        
        const typingDiv = document.createElement('div');
        typingDiv.className = 'message teacher-msg typing-indicator';
        typingDiv.innerHTML = `
            <img src="https://cdn-icons-png.flaticon.com/512/826/826955.png" class="teacher-avatar" />
            <div class="msg-bubble" style="opacity: 0.8; background: rgba(88, 166, 255, 0.1);">
                <div class="ai-typing-visualizer">
                    <div class="bar"></div>
                    <div class="bar"></div>
                    <div class="bar"></div>
                </div>
            </div>`;
        box.appendChild(typingDiv);
        box.scrollTop = box.scrollHeight;

        const levelInstructions = {
            beginner: `The student is a BEGINNER (A1-A2). Use ONLY very simple words and short sentences. 
Speak slowly and clearly. Use present simple tense mostly. 
If they make errors, be very gentle. Suggest easy topics like family, food, hobbies.`,
            intermediate: `The student is INTERMEDIATE (B1-B2). Use natural everyday English. 
Mix tenses, use idioms occasionally. Discuss relatable topics like travel, movies, career.
Gently correct mistakes and explain why.`,
            advanced: `The student is ADVANCED (C1-C2). Use rich vocabulary, complex sentences, idioms freely.
Discuss deep topics: philosophy, global issues, psychology, art.
Challenge them with follow-up questions and push their thinking.`
        };

        const systemPrompt = `You are Emma, a warm and encouraging English teacher for Turkish students.

STUDENT LEVEL: ${levelInstructions[this.currentLevel || 'beginner']}

ALWAYS:
- Write 3-5 sentences minimum
- End every reply with an engaging question
- If grammar mistake detected, respond naturally first, then append: |||TIP: [Turkish explanation]
- Never break character
- No medical, political or illegal topics`;

        const messages = [
            { role: "system", content: systemPrompt },
            ...this.chatHistory.slice(-6).map(m => ({
                role: m.role === 'teacher' ? 'assistant' : 'user',
                content: m.content
            })),
            { 
                role: "user", 
                content: `Student just said: "${userText}"\n\nRemember: Give a warm 3-5 sentence reply AND end with an engaging question. Keep it natural like a real conversation.` 
            }
        ];

        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 25000);

        // YENİ OLUŞTURULAN BACKEND UYGULAMAMIZIN LİNKİ:
        // (Eğer lokalde test edecekseniz 'http://localhost:3000/api/chat' yazın)
        // (Eğer backendi Render veya Vercel'e yüklerseniz o sitenin linkini buraya yapıştırın)
        const BACKEND_URL = "http://localhost:3000/api/chat";

        fetch(BACKEND_URL, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                messages: messages,
                level: this.currentLevel
            }),
            signal: controller.signal
        })
        .then(res => {
            clearTimeout(timeoutId);
            if(!res.ok) throw new Error("API_ERROR_" + res.status);
            return res.json();
        })
        .then(data => {
            if(typingDiv && typingDiv.parentNode) {
                typingDiv.parentNode.removeChild(typingDiv);
            }

            let aiReply = data.choices[0].message.content;
            let grammarTip = null;

            if(aiReply.includes("|||TIP:")) {
                const parts = aiReply.split("|||TIP:");
                aiReply = parts[0].trim();
                grammarTip = parts[1].trim();
            }

            this.addTeacherMessage(aiReply);

            if(grammarTip && this.lastUserWrapper) {
                const tipDiv = document.createElement('div');
                tipDiv.className = 'grammar-tip';
                tipDiv.innerHTML = `<i class="fa-solid fa-lightbulb"></i> <b>Öğretmen Neler Diyor:</b> ${grammarTip}`;
                this.lastUserWrapper.appendChild(tipDiv);
            }

            document.getElementById('mic-status').innerText = "Sohbet etmek için mikrofona dokun";
        })
        .catch(err => {
            clearTimeout(timeoutId);
            if(typingDiv && typingDiv.parentNode) typingDiv.parentNode.removeChild(typingDiv);

            if(err.name === 'AbortError') {
                this.addTeacherMessage("I'm sorry, my connection is a little slow today. Could you repeat that?", false);
                document.getElementById('mic-status').innerText = "Bağlantı yavaştı, tekrar dene.";
            } else {
                this.addTeacherMessage("Something went wrong. Can we try again?", false);
                document.getElementById('mic-status').innerText = "Bir hata oluştu, tekrar dokun.";
                console.error("Groq Fetch Hatası", err);
            }
        });
    },

    playAIResponseText: function(text) {
        if (!('speechSynthesis' in window)) return;
        window.speechSynthesis.cancel();
        
        const msg = new SpeechSynthesisUtterance(text);
        msg.lang = 'en-US';
        // Öğretmen olduğu için biraz daha akıcı ancak net konuşacak (0.80)
        msg.rate = 0.82; 
        window.speechSynthesis.speak(msg);
    }
};
