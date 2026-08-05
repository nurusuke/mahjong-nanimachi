/**
 * 清一色 何待ち練習アプリ - UIコントローラ
 */

(() => {
    // モード
    const MODE_PRACTICE = 'practice';
    const MODE_CHALLENGE = 'challenge';
    const CHALLENGE_TIME = 60;
    const MAX_LIVES = 3;
    const COMBO_BONUS_INTERVAL = 2; // 2連続正解ごとにボーナス
    const BONUS_TIME = 5; // ボーナスで追加される秒数

    // 状態管理
    let currentMode = null;
    let shuffleMode = false; // true = 鬼（理牌なし）
    let currentHand = null;
    let currentWaits = [];
    let currentSuit = 'm';
    let selectedAnswers = new Set();
    let correctCount = 0;
    let wrongCount = 0;
    let answered = false;

    // チャレンジモード用
    let timerInterval = null;
    let timeRemaining = CHALLENGE_TIME;
    let lives = MAX_LIVES;
    let combo = 0;
    let maxCombo = 0;

    // 牌の表示文字（結果表示用）
    const TILE_CHARS = {
        m: ['一', '二', '三', '四', '五', '六', '七', '八', '九'],
        p: ['①', '②', '③', '④', '⑤', '⑥', '⑦', '⑧', '⑨'],
        s: ['1', '2', '3', '4', '5', '6', '7', '8', '9']
    };

    // DOM要素
    const modeSelect = document.getElementById('mode-select');
    const sortSelect = document.getElementById('sort-select');
    const gameArea = document.getElementById('game-area');
    const challengeResult = document.getElementById('challenge-result');
    const handDisplay = document.getElementById('hand-display');
    const answerButtons = document.getElementById('answer-buttons');
    const submitBtn = document.getElementById('submit-btn');
    const nextBtn = document.getElementById('next-btn');
    const resultDiv = document.getElementById('result');
    const correctCountEl = document.getElementById('correct-count');
    const wrongCountEl = document.getElementById('wrong-count');
    const accuracyEl = document.getElementById('accuracy');
    const timerBar = document.getElementById('timer-bar');
    const timerFill = document.getElementById('timer-fill');
    const timerDisplay = document.getElementById('timer-display');
    const gameDescription = document.getElementById('game-description');
    const livesDisplay = document.getElementById('lives-display');
    const comboDisplay = document.getElementById('combo-display');

    // 一時保存（モード選択 → 理牌選択の間）
    let pendingMode = null;

    // モード選択ボタン（第1段階: 練習 or チャレンジ）
    document.getElementById('mode-practice').addEventListener('click', () => showSortSelect(MODE_PRACTICE));
    document.getElementById('mode-challenge').addEventListener('click', () => showSortSelect(MODE_CHALLENGE));

    // 理牌選択ボタン（第2段階: 通常 or 鬼）
    document.getElementById('sort-normal').addEventListener('click', () => {
        shuffleMode = false;
        startGame(pendingMode);
    });
    document.getElementById('sort-oni').addEventListener('click', () => {
        shuffleMode = true;
        startGame(pendingMode);
    });
    document.getElementById('back-to-mode-btn').addEventListener('click', () => {
        sortSelect.style.display = 'none';
        modeSelect.style.display = 'block';
    });

    document.getElementById('back-btn').addEventListener('click', backToModeSelect);
    document.getElementById('back-from-result-btn').addEventListener('click', backToModeSelect);
    document.getElementById('retry-btn').addEventListener('click', () => {
        startGame(currentMode);
    });

    // 回答ボタン
    submitBtn.addEventListener('click', checkAnswer);
    nextBtn.addEventListener('click', () => {
        // チャレンジモード: タイマー再開して次の問題
        if (currentMode === MODE_CHALLENGE) {
            if (lives <= 0) {
                endChallenge('lives');
                return;
            }
            if (timeRemaining <= 0) {
                endChallenge('time');
                return;
            }
            resumeTimer();
        }
        newQuestion();
    });

    /**
     * 理牌選択画面を表示
     */
    function showSortSelect(mode) {
        pendingMode = mode;
        modeSelect.style.display = 'none';
        sortSelect.style.display = 'block';
    }

    /**
     * ゲーム開始
     */
    function startGame(mode) {
        currentMode = mode;
        correctCount = 0;
        wrongCount = 0;
        answered = false;
        combo = 0;
        maxCombo = 0;
        lives = MAX_LIVES;

        // 画面切り替え
        modeSelect.style.display = 'none';
        sortSelect.style.display = 'none';
        challengeResult.style.display = 'none';
        gameArea.style.display = 'block';

        // モード別設定
        const oniLabel = shuffleMode ? ' 👹' : '';
        if (mode === MODE_CHALLENGE) {
            gameDescription.textContent = `制限時間内にできるだけ多く正解しよう！${oniLabel}`;
            timerBar.style.display = 'block';
            updateLivesDisplay();
            updateComboDisplay();
            startTimer();
        } else {
            gameDescription.textContent = `テンパイ手牌の待ち牌をすべて選んでください${oniLabel}`;
            timerBar.style.display = 'none';
        }

        updateStats();
        newQuestion();
    }

    /**
     * モード選択に戻る
     */
    function backToModeSelect() {
        stopTimer();
        modeSelect.style.display = 'block';
        sortSelect.style.display = 'none';
        gameArea.style.display = 'none';
        challengeResult.style.display = 'none';
        currentMode = null;
    }

    /**
     * タイマー開始
     */
    function startTimer() {
        timeRemaining = CHALLENGE_TIME;
        updateTimerDisplay();

        timerInterval = setInterval(() => {
            timeRemaining--;
            updateTimerDisplay();

            if (timeRemaining <= 0) {
                stopTimer();
                endChallenge('time');
            }
        }, 1000);
    }

    /**
     * タイマー停止
     */
    function stopTimer() {
        if (timerInterval) {
            clearInterval(timerInterval);
            timerInterval = null;
        }
    }

    /**
     * タイマー一時停止（回答後）
     */
    function pauseTimer() {
        stopTimer();
    }

    /**
     * タイマー再開
     */
    function resumeTimer() {
        if (timerInterval) return; // 既に動いていたら何もしない
        timerInterval = setInterval(() => {
            timeRemaining--;
            updateTimerDisplay();

            if (timeRemaining <= 0) {
                stopTimer();
                endChallenge('time');
            }
        }, 1000);
    }

    /**
     * タイマー表示更新
     */
    function updateTimerDisplay() {
        timerDisplay.textContent = timeRemaining;
        const percent = (timeRemaining / CHALLENGE_TIME) * 100;
        timerFill.style.width = Math.min(percent, 100) + '%';

        if (timeRemaining <= 10) {
            timerFill.className = 'timer-fill danger';
        } else if (timeRemaining <= 20) {
            timerFill.className = 'timer-fill warning';
        } else {
            timerFill.className = 'timer-fill';
        }
    }

    /**
     * ライフ表示更新
     */
    function updateLivesDisplay() {
        let html = '';
        for (let i = 0; i < MAX_LIVES; i++) {
            if (i < lives) {
                html += '<span class="life">❤️</span>';
            } else {
                html += '<span class="life lost">🖤</span>';
            }
        }
        livesDisplay.innerHTML = html;
    }

    /**
     * コンボ表示更新
     */
    function updateComboDisplay() {
        if (combo >= 2) {
            comboDisplay.textContent = `🔥 ${combo}コンボ`;
            comboDisplay.className = 'combo-display';
        } else if (combo === 1) {
            comboDisplay.textContent = '';
            comboDisplay.className = 'combo-display';
        } else {
            comboDisplay.textContent = '';
            comboDisplay.className = 'combo-display';
        }
    }

    /**
     * ボーナスタイム追加の通知表示
     */
    function showBonusNotification() {
        const notification = document.createElement('div');
        notification.className = 'bonus-notification';
        notification.textContent = `+${BONUS_TIME}秒 ボーナス！`;
        document.body.appendChild(notification);

        // コンボ表示も光らせる
        comboDisplay.className = 'combo-display bonus';

        setTimeout(() => {
            notification.remove();
        }, 1500);
    }

    /**
     * チャレンジモード終了
     */
    function endChallenge(reason) {
        stopTimer();
        gameArea.style.display = 'none';
        challengeResult.style.display = 'block';

        const titleEl = document.getElementById('result-title');
        const finalQuestion = document.getElementById('final-question');

        if (reason === 'lives') {
            titleEl.textContent = '💔 ゲームオーバー！';
            // 最後の問題と正解を表示
            finalQuestion.style.display = 'block';
            renderFinalQuestion();
        } else {
            titleEl.textContent = '⏱️ タイムアップ！';
            finalQuestion.style.display = 'none';
        }

        document.getElementById('final-correct').textContent = correctCount;
        document.getElementById('final-wrong').textContent = wrongCount;
        const total = correctCount + wrongCount;
        const accuracy = total > 0 ? Math.round((correctCount / total) * 100) : 0;
        document.getElementById('final-accuracy').textContent = accuracy + '%';
        document.getElementById('final-combo').textContent = maxCombo;
    }

    /**
     * ゲームオーバー画面に最後の問題と正解を表示
     */
    function renderFinalQuestion() {
        const finalHandDisplay = document.getElementById('final-hand-display');
        const finalAnswerDisplay = document.getElementById('final-answer-display');

        // 手牌表示
        if (currentHand) {
            const tileList = Mahjong.tilesToList(currentHand);
            finalHandDisplay.innerHTML = tileList.map(num =>
                `<div class="tile-wrapper">${TileRenderer.render(currentSuit, num)}</div>`
            ).join('');
        }

        // 正解の待ち牌を表示（正解を緑、間違いを赤で）
        let html = '<p class="final-question-label">正解: ';
        const chars = TILE_CHARS[currentSuit];
        html += currentWaits.map(w => chars[w - 1]).join(' ');
        html += '</p><div style="display:flex;justify-content:center;gap:4px;flex-wrap:nowrap;margin-top:8px;">';
        for (let i = 1; i <= 9; i++) {
            const isWait = currentWaits.includes(i);
            const wasSelected = selectedAnswers.has(i);
            let cls = 'answer-tile-btn';
            if (isWait && wasSelected) cls += ' correct';
            else if (isWait && !wasSelected) cls += ' missed';
            else if (!isWait && wasSelected) cls += ' wrong';

            if (isWait || wasSelected) {
                html += `<div class="${cls}">${TileRenderer.render(currentSuit, i)}</div>`;
            }
        }
        html += '</div>';
        finalAnswerDisplay.innerHTML = html;
    }

    /**
     * 新しい問題を生成
     */
    function newQuestion() {
        // 萬・筒・索をランダムに選択
        const suits = ['m', 'p', 's'];
        currentSuit = suits[Math.floor(Math.random() * suits.length)];

        currentHand = Mahjong.generateTenpaiHand();
        currentWaits = Mahjong.findWaits(currentHand);
        selectedAnswers = new Set();
        answered = false;

        renderHand();
        renderAnswerButtons();

        submitBtn.style.display = 'inline-block';
        submitBtn.disabled = false;
        nextBtn.style.display = 'none';
        resultDiv.style.display = 'none';
    }

    /**
     * 手牌を描画
     */
    function renderHand() {
        if (!currentHand) return;

        let tileList = Mahjong.tilesToList(currentHand);

        // 鬼モード: 牌をシャッフルして表示
        if (shuffleMode) {
            tileList = shuffleArray([...tileList]);
        }

        handDisplay.innerHTML = tileList.map(num =>
            `<div class="tile-wrapper">${TileRenderer.render(currentSuit, num)}</div>`
        ).join('');
    }

    /**
     * 配列をシャッフル（Fisher-Yates）
     */
    function shuffleArray(arr) {
        for (let i = arr.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [arr[i], arr[j]] = [arr[j], arr[i]];
        }
        return arr;
    }

    /**
     * 回答ボタンを描画
     */
    function renderAnswerButtons() {
        answerButtons.innerHTML = '';
        for (let i = 1; i <= 9; i++) {
            const btn = document.createElement('button');
            btn.className = 'answer-tile-btn';
            btn.innerHTML = TileRenderer.render(currentSuit, i);
            btn.dataset.value = i;

            if (answered) {
                if (currentWaits.includes(i) && selectedAnswers.has(i)) {
                    btn.classList.add('correct');
                } else if (!currentWaits.includes(i) && selectedAnswers.has(i)) {
                    btn.classList.add('wrong');
                } else if (currentWaits.includes(i) && !selectedAnswers.has(i)) {
                    btn.classList.add('missed');
                }
            } else {
                if (selectedAnswers.has(i)) {
                    btn.classList.add('selected');
                }
                btn.addEventListener('click', () => toggleAnswer(i));
            }

            answerButtons.appendChild(btn);
        }
    }

    /**
     * 回答の選択/解除
     */
    function toggleAnswer(num) {
        if (answered) return;

        if (selectedAnswers.has(num)) {
            selectedAnswers.delete(num);
        } else {
            selectedAnswers.add(num);
        }
        renderAnswerButtons();
    }

    /**
     * 回答をチェック
     */
    function checkAnswer() {
        if (selectedAnswers.size === 0) {
            resultDiv.style.display = 'block';
            resultDiv.className = 'result wrong';
            resultDiv.textContent = '待ち牌を1つ以上選んでください';
            return;
        }

        answered = true;

        const selectedArray = [...selectedAnswers].sort();
        const waitsArray = [...currentWaits].sort();

        const isCorrect =
            selectedArray.length === waitsArray.length &&
            selectedArray.every((v, i) => v === waitsArray[i]);

        // チャレンジモード: 回答後はタイマー一時停止
        if (currentMode === MODE_CHALLENGE) {
            pauseTimer();
        }

        if (isCorrect) {
            correctCount++;
            combo++;
            if (combo > maxCombo) maxCombo = combo;

            resultDiv.className = 'result correct';
            resultDiv.textContent = `正解！ 待ち: ${formatWaits(currentWaits)}`;

            // チャレンジモード: 2連続正解ごとにボーナスタイム
            if (currentMode === MODE_CHALLENGE && combo > 0 && combo % COMBO_BONUS_INTERVAL === 0) {
                timeRemaining += BONUS_TIME;
                updateTimerDisplay();
                showBonusNotification();
            }
        } else {
            wrongCount++;
            combo = 0;

            resultDiv.className = 'result wrong';
            resultDiv.textContent = `不正解… 正解は: ${formatWaits(currentWaits)}`;

            // チャレンジモード: ライフ減少
            if (currentMode === MODE_CHALLENGE) {
                lives--;
                updateLivesDisplay();
            }
        }

        if (currentMode === MODE_CHALLENGE) {
            updateComboDisplay();
        }

        resultDiv.style.display = 'block';
        updateStats();
        renderAnswerButtons();

        if (currentMode === MODE_CHALLENGE) {
            submitBtn.style.display = 'none';

            // ライフ0: ゲームオーバー画面に最後の問題を表示
            if (lives <= 0) {
                setTimeout(() => endChallenge('lives'), 1200);
            } else if (isCorrect) {
                // 正解: 1秒後に自動で次の問題（タイマー再開）
                setTimeout(() => {
                    if (timeRemaining > 0 && lives > 0) {
                        resumeTimer();
                        newQuestion();
                    }
                }, 1000);
            } else {
                // 不正解（ライフ残あり）: ボタンで確認してから進む
                nextBtn.style.display = 'inline-block';
            }
        } else {
            submitBtn.style.display = 'none';
            nextBtn.style.display = 'inline-block';
        }
    }

    /**
     * 待ち牌をフォーマット
     */
    function formatWaits(waits) {
        const chars = TILE_CHARS[currentSuit];
        return waits.map(w => chars[w - 1]).join(' ');
    }

    /**
     * 統計を更新
     */
    function updateStats() {
        correctCountEl.textContent = correctCount;
        wrongCountEl.textContent = wrongCount;
        const total = correctCount + wrongCount;
        accuracyEl.textContent = total > 0 ? Math.round((correctCount / total) * 100) : 0;
    }
})();
