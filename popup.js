const GEMINI_API_KEY = "YOUR_KEY";
const API_URL = `https://generativelanguage.googleapis.com/v1/models/gemini-2.5-flash:generateContent?key=${GEMINI_API_KEY}`;

// --- Biến toàn cục ---
let currentTopic = localStorage.getItem('currentTopic') || "";
let lessons = [];
let currentIndex = parseInt(localStorage.getItem('lessonIndex')) || 0;

// --- Load trạng thái từ localStorage ---
function loadState() {
    const storedTopic = localStorage.getItem('currentTopic');
    const storedIndex = localStorage.getItem('lessonIndex');

    currentTopic = storedTopic || "";
    currentIndex = storedIndex ? parseInt(storedIndex) : 0;
}

// --- Hiển thị màn hình học ---
function showScreen() {
    document.getElementById('lesson-screen').classList.remove('hidden');
    document.getElementById('topicDisplay').classList.remove('hidden');
}

// --- Hàm helper set trạng thái loading cho từng nút ---
function setButtonLoading(button, isLoading, loadingText, defaultText) {
    if (!button) return;
    button.textContent = isLoading ? loadingText : defaultText;
    button.disabled = isLoading;
}

// --- Hàm quản lý trạng thái từng nút ---
function toggleStartBtn(isLoading) {
    setButtonLoading(
        document.getElementById('startLearningBtn'),
        isLoading,
        '🔄 Đang tải...',
        '🔍 Bắt đầu Học'
    );
}

function toggleRandomBtn(isLoading) {
    // Thêm dòng này để ẩn thông báo lỗi
    document.getElementById('error-message').textContent = '';
    setButtonLoading(
        document.getElementById('randomTopicBtn'),
        isLoading,
        '🔄 Đang tải...',
        '🎲 Ngẫu nhiên'
    );
}

function toggleNextBtn(isLoading) {
    const nextBtn = document.getElementById('nextBtn');
    if (!nextBtn) return;
    if (isLoading) {
        nextBtn.innerHTML = '<span>🔄</span><span>Đang tải...</span>';
        nextBtn.disabled = true;
    } else {
        nextBtn.innerHTML = '<span>🤖</span><span>Tạo bài mới</span>';
        nextBtn.disabled = false;
    }
}

// --- Cập nhật trạng thái nút Next ---
function loadNextButtonState() {
    const nextBtn = document.getElementById('nextBtn');
    nextBtn.innerHTML = '<span>🤖</span><span>Tạo bài mới</span>';
    nextBtn.classList.remove('hidden');
    nextBtn.disabled = false;
}

// --- Tải bài học mới từ API ---
async function getNewLesson(topic = "", loadingBtn = null) {
    if (topic) currentTopic = topic;
    else if (loadingBtn === 'random') currentTopic = "Ngẫu nhiên";

    // Bật loading icon
    if (loadingBtn === 'start') toggleStartBtn(true);
    else if (loadingBtn === 'random') toggleRandomBtn(true);
    else if (loadingBtn === 'next') toggleNextBtn(true);

    // Lấy danh sách từ đã dùng cho chủ đề này
    let usedWords = JSON.parse(localStorage.getItem("usedWords_" + currentTopic) || "[]");

    // ===== PROMPT =====
    let promptText = `
    Tạo 1 bài học tiếng Anh, tối đa 50 từ.
    Trả về MẢNG JSON: [{word:"",phonetic:"",meaning:"",example:"",exampleVi:"",question:"",questionVi:"",answer:"",answerVi:""}].
    Lưu ý: Trường "meaning" phải là NGHĨA TIẾNG VIỆT. Không thêm văn bản khác.
    `;

    if (currentTopic && currentTopic !== "Ngẫu nhiên") {
        promptText += `Chủ đề của bài học: ${currentTopic}. `;
    } else if (loadingBtn === 'random') {
        promptText += "Chủ đề phải được chọn ngẫu nhiên. ";
    }

    if (usedWords.length > 0) {
        promptText += `Không được sử dụng lại các từ sau: ${JSON.stringify(usedWords)}.`;
    }

    const bodyPayload = {
        contents: [{ role: "user", parts: [{ text: promptText }] }]
    };

    try {
        const response = await fetch(API_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(bodyPayload)
        });

        if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);

        const data = await response.json();
        const rawJsonString = data.candidates[0].content.parts[0].text;
        const jsonMatch = rawJsonString.match(/```json\s*([\s\S]*?)\s*```/);
        const cleanJsonString = (jsonMatch && jsonMatch[1]) ? jsonMatch[1].trim() : rawJsonString.trim();
        const lessonArray = JSON.parse(cleanJsonString);

        if (lessonArray && lessonArray.length > 0) {
            const newLesson = lessonArray[0];

            let usedWords = JSON.parse(localStorage.getItem("usedWords_" + currentTopic) || "[]");
            let newWord = newLesson.word.toLowerCase();
            if (!usedWords.includes(newWord)) usedWords.push(newWord);
            localStorage.setItem("usedWords_" + currentTopic, JSON.stringify(usedWords));

            lessons = [newLesson];
            currentIndex = 0;
            localStorage.setItem('currentTopic', currentTopic);
            localStorage.setItem('lessonIndex', currentIndex.toString());

            loadLesson();
            showScreen();
        } else {
            alert("Lỗi: API không trả về bài học nào.");
        }
    } catch (e) {
        console.error("Lỗi khi tải bài học:", e);
        alert("Lỗi khi tải bài học từ API. Vui lòng kiểm tra API Key và định dạng phản hồi.");
    } finally {
        // Tắt loading nút tương ứng
        if (loadingBtn === 'start') toggleStartBtn(false);
        else if (loadingBtn === 'random') toggleRandomBtn(false);
        else if (loadingBtn === 'next') toggleNextBtn(false);
    }
}

// --- Load lesson lên giao diện ---
function loadLesson() {
    const elements = {
        word: document.getElementById('word'),
        phonetic: document.getElementById('phonetic'),
        meaning: document.getElementById('meaning'),
        example: document.getElementById('example'),
        exampleVi: document.getElementById('example-vi'),
        question: document.getElementById('question'),
        questionVi: document.getElementById('question-vi'),
        answer: document.getElementById('answer'),
        answerVi: document.getElementById('answer-vi'),
        topicDisplay: document.getElementById('topicDisplay'),
        startScreen: document.getElementById('start-screen'),
        lessonScreen: document.getElementById('lesson-screen')
    };

    if (lessons.length === 0) {
        elements.word.textContent = "Hãy bắt đầu học!";
        elements.meaning.textContent = "Nhập chủ đề và bấm 'Bắt đầu Học' hoặc chọn 'Ngẫu nhiên'!";
        Object.keys(elements).filter(k => !['word', 'meaning', 'topicDisplay', 'startScreen', 'lessonScreen'].includes(k))
            .forEach(k => { if (elements[k]) elements[k].textContent = ""; });
        elements.topicDisplay.textContent = `Chủ đề đang học: Chưa chọn`;
        elements.startScreen.classList.remove('hidden');
        elements.lessonScreen.classList.add('hidden');
        document.getElementById('topicDisplay').classList.add('hidden');
        return;
    }

    const lesson = lessons[currentIndex];
    const { word, phonetic, meaning, example, exampleVi, question, questionVi, answer, answerVi } = lesson;
    elements.topicDisplay.textContent = `Chủ đề đang học: ${currentTopic || 'Chưa chọn'}`;

    elements.word.textContent = word;
    elements.phonetic.textContent = phonetic;
    elements.meaning.textContent = meaning;
    elements.example.innerHTML = highlightWord('✨ ' + example, word);
    elements.exampleVi.textContent = `(${exampleVi})`;
    elements.question.innerHTML = highlightWord(question, word);
    elements.questionVi.textContent = questionVi;
    elements.answer.innerHTML = highlightWord(answer, word);
    elements.answerVi.textContent = answerVi;

    loadNextButtonState();
}

// --- Chuyển sang bài học tiếp theo ---
function nextLesson() {
    getNewLesson(currentTopic, 'next');
}

// --- Text-to-Speech ---
function speak(text) {
    if ('speechSynthesis' in window) {
        speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.lang = 'en-US';
        utterance.rate = 0.9;
        speechSynthesis.speak(utterance);
    }
}

// --- Highlight từ vựng trong câu ---
function highlightWord(text, word) {
    if (!word || !text) return text;
    const escapedWord = word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(`\\b(${escapedWord}[a-z']?)\\b`, 'gi');
    const highlightTag = '<span style="font-weight: bold; color: #e67e22;">$&</span>';
    return text.replace(regex, highlightTag);
}

// --- DOM Loaded ---
document.addEventListener('DOMContentLoaded', function () {
    loadState();
    loadLesson();

    document.getElementById('startLearningBtn').addEventListener('click', () => {
        // 1. Lấy giá trị của input và element hiển thị lỗi
        const topicInput = document.getElementById('topicInput');
        const topic = topicInput.value.trim();
        const errorMessageElement = document.getElementById('error-message');

        // 2. Xóa thông báo lỗi cũ trước khi kiểm tra mới
        errorMessageElement.textContent = '';

        // 3. Kiểm tra validation
        if (topic) {
            // Nếu input hợp lệ, thực hiện chức năng chính
            getNewLesson(topic, 'start');
        } else {
            errorMessageElement.textContent = "Vui lòng nhập chủ đề!";
            topicInput.focus();
        }
    });

    document.getElementById('randomTopicBtn').addEventListener('click', () => {
        getNewLesson("", 'random');
    });

    document.getElementById('nextBtn').addEventListener('click', nextLesson);

    document.getElementById('wordSpeaker').addEventListener('click', () => speak(document.getElementById('word').textContent));
    document.getElementById('questionSpeaker').addEventListener('click', () => speak(document.getElementById('question').textContent));
    document.getElementById('answerSpeaker').addEventListener('click', () => speak(document.getElementById('answer').textContent));

    if (lessons.length > 0) showScreen();
});
