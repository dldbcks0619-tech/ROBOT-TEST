// 파이어베이스 설정
const firebaseConfig = {
    apiKey: "AIzaSyB61k8tmQOQkMd0umkMf_Tj-Wx6hFXJI2g",
    authDomain: "robot-test-45d7d.firebaseapp.com",
    projectId: "robot-test-45d7d",
    storageBucket: "robot-test-45d7d.firebasestorage.app",
    messagingSenderId: "603273240007",
    appId: "1:603273240007:web:f6677b9185ecdbd3084de2",
    measurementId: "G-EXVZ6R9HH"
};

// 파이어베이스 초기화 (브라우저 호환 모드)
try {
    if (!firebase.apps.length) {
        firebase.initializeApp(firebaseConfig);
    }
    // file:// 통신 지연 문제를 해결하는 필수 설정
    firebase.firestore().settings({ experimentalForceLongPolling: true, merge: true });
} catch (e) {
    console.error("파이어베이스 초기화 에러:", e);
}

const db = firebase.firestore();

console.log("로봇소프트웨어과 호환 모드 시스템 활성화 완료");

// 전역 변수
window.currentEditingId = null;

// --- 1. 관리자 트리거 ---
let clickCount = 0;
let clickTimer;
window.triggerAdminCounter = function() {
    clickCount++;
    clearTimeout(clickTimer);
    clickTimer = setTimeout(() => { clickCount = 0; }, 2000);
    if (clickCount >= 5) {
        const pw = prompt("관리자 인증이 필요합니다. 암호를 입력하세요:");
        if (pw === "0619") {
            sessionStorage.setItem('isAdmin', 'true');
            alert("관리자 모드 활성화!");
            window.location.href = "admin.html";
        } else { alert("비밀번호 오류"); }
        clickCount = 0;
    }
};

// --- 2. 동아리 탭 전환 ---
window.switchClub = function(id) {
    const clubData = {
        MAS: { t: "MAS (Maker Automation System)", d: "로봇 제작 및 각종 대회 출전을 목표로 협업하며 실무 지식을 키워나가는 정통 동아리입니다.", i: "robot_club_project_1777857755302.png" },
        MCA: { t: "MCA (Micro Controller Apps)", d: "마이크로 컨트롤러를 활용한 임베디드 프로그래밍 및 앱 연동 프로젝트 전문 동아리입니다.", i: "mca.png" },
        MoAS: { t: "MoAS (Mobile Autonomous Systems)", d: "모바일 자율 주행 로봇과 SLAM 기술을 연구하는 고도화 로보틱스 동아리입니다.", i: "hero_robot_lab_1777857345473.png" },
        SMART: { t: "SMART (Smart Factory & AI)", d: "스마트 팩토리 시스템 및 인공지능 기반 공정 자동화 솔루션을 연구합니다.", i: "robot_mascot_1777857549805.png" },
        UR: { t: "UR (Universal Robots)", d: "협동 로봇 기초 제어 및 실제 산업용 로봇 응용 기술을 학습하는 동아리입니다.", i: "1234.png" }
    };
    const data = clubData[id];
    if (data) {
        document.getElementById('club-img').src = data.i;
        document.getElementById('club-name').innerText = data.t;
        document.getElementById('club-desc').innerText = data.d;
        document.querySelectorAll('.tab-btn').forEach(b => {
             b.classList.remove('active');
             if(b.innerText === id) b.classList.add('active');
        });
    }
};

// 폼 초기화 함수
window.clearForm = function() {
    document.getElementById('title-input').value = "";
    document.getElementById('author-input').value = "";
    document.getElementById('post-password').value = "";
    document.getElementById('body-input').value = "";
};

// --- 3. 게시물 목록 불러오기 (실시간) ---
function listenPosts() {
    const container = document.getElementById('posts-container');
    if (!container) return;

    let hasLoaded = false;

    // 무한 로딩 방지용 타임아웃
    setTimeout(() => {
        if (!hasLoaded) {
            container.innerHTML = `<div style="text-align:center; padding:3rem; color:red;">
                <h3><i class="fas fa-exclamation-triangle"></i> 연결 지연</h3>
                <p>파이어베이스 서버와의 연결이 지연되고 있습니다.</p>
            </div>`;
        }
    }, 4000);

    db.collection("posts").orderBy("createdAt", "desc").onSnapshot((snapshot) => {
        hasLoaded = true;
        
        if (snapshot.empty) {
            container.innerHTML = `<div style="text-align:center; padding:5rem; color:#94a3b8;">게시글이 아직 없습니다. 첫 글을 등록해 보세요!</div>`;
            return;
        }

        container.innerHTML = snapshot.docs.map(docSnap => {
            const p = docSnap.data();
            return `
                <div class="post-card" onclick="viewPostDetail('${docSnap.id}')" style="cursor:pointer; margin-bottom:1rem; padding:1.5rem; background:white; border-radius:12px; box-shadow:0 2px 10px rgba(0,0,0,0.05);">
                    <div style="display:flex; justify-content:space-between; align-items:center;">
                        <div>
                            <h4 style="margin-bottom:0.5rem; font-size:1.1rem; color:#1e293b;">${p.title}</h4>
                            <div style="font-size:0.85rem; color:#94a3b8;">
                                <span><i class="far fa-user"></i> ${p.author}</span> | <span><i class="far fa-calendar"></i> ${p.date}</span>
                            </div>
                        </div>
                        <div style="color:#cbd5e1;"><i class="fas fa-chevron-right"></i></div>
                    </div>
                </div>
            `;
        }).join('');
    }, (error) => {
        hasLoaded = true;
        console.error("데이터 로딩 실패:", error);
        container.innerHTML = `<div style="text-align:center; padding:5rem; color:red;">데이터베이스 오류 발생! 파이어베이스 콘솔에서 권한을 확인해주세요.</div>`;
    });
}

// --- 4. 게시글 등록 & 수정 ---
window.savePost = async function() {
    const title = document.getElementById('title-input').value;
    const author = document.getElementById('author-input').value;
    const pwd = document.getElementById('post-password').value;
    const body = document.getElementById('body-input').value;

    if (!title || !author || !body) { 
        alert("제목, 작성자, 내용을 모두 채워주세요."); 
        return; 
    }

    try {
        if (window.currentEditingId) {
            await db.collection("posts").doc(window.currentEditingId).update({
                title: title, author: author, body: body
            });
            alert("수정 완료되었습니다.");
            window.clearForm();
            window.showListView();
            window.scrollTo(0, 0);
        } else {
            // 새글 등록 검증
            if (!pwd || pwd.length !== 4) {
                alert("비밀번호는 반드시 숫자 4자리로 입력해야 합니다.");
                return;
            }

            // 등록 시도 (타임아웃 적용하여 무한 대기 방지)
            const addPromise = db.collection("posts").add({
                title: title, author: author, pwd: pwd, body: body,
                date: new Date().toLocaleDateString(),
                createdAt: firebase.firestore.FieldValue.serverTimestamp()
            });

            // 5초 내에 동작 안하면 에러처리
            const timeoutPromise = new Promise((resolve, reject) => {
                setTimeout(() => reject(new Error("네트워크 지연 발생")), 5000);
            });

            await Promise.race([addPromise, timeoutPromise]);

            alert("게시글이 무사히 등록되었습니다!");
            window.clearForm();
            window.showListView();
            window.scrollTo(0, 0);
        }
    } catch (e) {
        console.error("업로드 에러:", e);
        alert("처리에 실패했습니다. 파이어베이스 권한문제이거나 연결 문제일 수 있습니다.\n에러내용: " + e.message);
    }
};

// --- 5. 게시글 상세보기 ---
window.viewPostDetail = function(id) {
    db.collection("posts").doc(id).get().then((docSnap) => {
        if (docSnap.exists) {
            const p = docSnap.data();
            document.getElementById('post-list-view').style.display = 'none';
            document.getElementById('post-detail-view').style.display = 'block';
            
            document.getElementById('detail-content').innerHTML = `
                <div style="border-bottom:1px solid #e2e8f0; padding-bottom:1rem; margin-bottom:1.5rem;">
                    <h3 style="font-size:1.8rem; color:var(--main-blue);">${p.title}</h3>
                    <p style="color:#64748b; font-size:0.9rem;">${p.author} | ${p.date}</p>
                </div>
                <div style="min-height:200px; line-height:1.8; color:#334155; white-space:pre-wrap;">${p.body}</div>
            `;
            
            document.getElementById('delete-btn').onclick = () => handleAuth(id, p.pwd, 'delete');
            document.getElementById('edit-btn').onclick = () => handleAuth(id, p.pwd, 'edit', p);
            
            listenComments(id);
        }
    });
};

// --- 6. 권한 확인 (삭제/수정) ---
function handleAuth(id, correctPwd, action, postData) {
    const input = prompt("비밀번호를 입력하세요:");
    if (input === correctPwd || input === "0619" || sessionStorage.getItem('isAdmin') === 'true') {
        if (action === 'delete') {
            if (confirm("이 게시글을 영구적으로 삭제하시겠습니까?")) {
                db.collection("posts").doc(id).delete().then(() => {
                    alert("게시글이 삭제되었습니다."); 
                    window.showListView();
                }).catch(e => alert("삭제 실패:" + e.message));
            }
        } else {
            // 수정 모드
            window.currentEditingId = id;
            window.showWriteForm();
            document.getElementById('title-input').value = postData.title;
            document.getElementById('author-input').value = postData.author;
            document.getElementById('body-input').value = postData.body;
            document.getElementById('post-password').parentElement.style.display = 'none';
        }
    } else { 
        alert("비밀번호가 일치하지 않습니다."); 
    }
}

// --- 7. 댓글 기능 ---
function listenComments(postId) {
    db.collection("posts").doc(postId).collection("comments").orderBy("createdAt", "asc").onSnapshot(snap => {
        const list = document.getElementById('comments-list');
        const count = document.getElementById('comment-count');
        if(count) count.innerText = snap.size;
        if(list) list.innerHTML = snap.docs.map(d => `<div style="padding:0.8rem; background:#f1f5f9; border-radius:8px; margin-bottom:0.5rem;"><strong>${d.data().author}</strong>: ${d.data().text}</div>`).join('');
    });
    window.addComment = function() {
        const input = document.getElementById('comment-input');
        if (input.value) {
            db.collection("posts").doc(postId).collection("comments").add({
                text: input.value, author: "익명", createdAt: firebase.firestore.FieldValue.serverTimestamp()
            });
            input.value = "";
        }
    };
}

// --- 8. 화면 전환 ---
window.showWriteForm = function() {
    document.getElementById('post-list-view').style.display = 'none';
    document.getElementById('post-detail-view').style.display = 'none';
    document.getElementById('post-write-view').style.display = 'block';
    
    // 수정모드가 아닌 새글쓰기일경우 폼 초기화
    if (!window.currentEditingId) {
        window.clearForm();
        const pwdWrap = document.getElementById('post-password').parentElement;
        if(pwdWrap) pwdWrap.style.display = 'block';
    }
};

window.showListView = function() {
    if(document.getElementById('post-list-view')) {
        document.getElementById('post-list-view').style.display = 'block';
        document.getElementById('post-detail-view').style.display = 'none';
        document.getElementById('post-write-view').style.display = 'none';
        window.currentEditingId = null;
        
        const pwdWrap = document.getElementById('post-password').parentElement;
        if(pwdWrap) pwdWrap.style.display = 'block';
    }
};

// 시작 시 초기화
document.addEventListener('DOMContentLoaded', function() {
    if (document.getElementById('posts-container')) listenPosts();
});
