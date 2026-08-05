/**
 * 麻雀の和了判定ロジック
 * 清一色の手牌生成と待ち牌判定を行う
 */

const Mahjong = (() => {
    /**
     * 手牌（14枚）が和了形かどうか判定する
     * @param {number[]} tiles - 各牌の枚数配列 (index 0-8 = 1-9)
     * @returns {boolean}
     */
    function isWinning(tiles) {
        // 合計14枚であることを確認
        const total = tiles.reduce((a, b) => a + b, 0);
        if (total !== 14) return false;

        // 七対子判定
        if (isChitoitsu(tiles)) return true;

        // 雀頭を抜いて4メンツ判定
        for (let i = 0; i < 9; i++) {
            if (tiles[i] >= 2) {
                const remaining = [...tiles];
                remaining[i] -= 2;
                if (canFormMentsu(remaining, 4)) {
                    return true;
                }
            }
        }
        return false;
    }

    /**
     * 七対子判定（7つの対子で構成されるか）
     * 同じ牌4枚を2つの対子として扱うことは不可（一般的ルール）
     * @param {number[]} tiles
     * @returns {boolean}
     */
    function isChitoitsu(tiles) {
        let pairs = 0;
        for (let i = 0; i < 9; i++) {
            if (tiles[i] === 2) pairs++;
            else if (tiles[i] !== 0) return false;
        }
        return pairs === 7;
    }

    /**
     * 残り牌からn個のメンツが作れるか判定
     * @param {number[]} tiles
     * @param {number} mentsuCount - 必要なメンツ数
     * @returns {boolean}
     */
    function canFormMentsu(tiles, mentsuCount) {
        const total = tiles.reduce((a, b) => a + b, 0);
        if (total === 0 && mentsuCount === 0) return true;
        if (total !== mentsuCount * 3) return false;

        // 最初の牌がある位置を見つける
        let first = -1;
        for (let i = 0; i < 9; i++) {
            if (tiles[i] > 0) {
                first = i;
                break;
            }
        }
        if (first === -1) return false;

        // 刻子を試す
        if (tiles[first] >= 3) {
            const remaining = [...tiles];
            remaining[first] -= 3;
            if (canFormMentsu(remaining, mentsuCount - 1)) {
                return true;
            }
        }

        // 順子を試す
        if (first <= 6 && tiles[first] >= 1 && tiles[first + 1] >= 1 && tiles[first + 2] >= 1) {
            const remaining = [...tiles];
            remaining[first] -= 1;
            remaining[first + 1] -= 1;
            remaining[first + 2] -= 1;
            if (canFormMentsu(remaining, mentsuCount - 1)) {
                return true;
            }
        }

        return false;
    }

    /**
     * テンパイ手牌（13枚）の待ち牌を求める
     * @param {number[]} tiles - 各牌の枚数配列 (index 0-8 = 1-9)
     * @returns {number[]} 待ち牌の番号配列 (1-9)
     */
    function findWaits(tiles) {
        const waits = [];
        for (let i = 0; i < 9; i++) {
            if (tiles[i] < 4) {
                const test = [...tiles];
                test[i] += 1;
                if (isWinning(test)) {
                    waits.push(i + 1); // 1-9で返す
                }
            }
        }
        return waits;
    }

    /**
     * テンパイ状態の13枚手牌をランダム生成する
     * 約10%の確率で七対子テンパイを出題（実戦の出現頻度に近い設定）
     * @returns {number[]} 各牌の枚数配列 (index 0-8)
     */
    function generateTenpaiHand() {
        const MAX_ATTEMPTS = 1000;

        // 約10%の確率で七対子テンパイを生成
        if (Math.random() < 0.1) {
            const chitoitsu = generateChitoitsuTenpai();
            if (chitoitsu) return chitoitsu;
        }

        for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
            // まず和了形（14枚）をランダムに生成し、1枚抜いてテンパイにする
            const hand = generateWinningHand();
            if (!hand) continue;

            // ランダムに1枚抜く
            const indices = [];
            for (let i = 0; i < 9; i++) {
                for (let j = 0; j < hand[i]; j++) {
                    indices.push(i);
                }
            }
            const removeIdx = indices[Math.floor(Math.random() * indices.length)];
            hand[removeIdx] -= 1;

            // 待ちが1種類以上あることを確認
            const waits = findWaits(hand);
            if (waits.length >= 1) {
                return hand;
            }
        }

        // フォールバック: 簡単な手牌を返す
        // 1112345678999 (九蓮宝燈テンパイ形)
        return [3, 1, 1, 1, 1, 1, 1, 1, 3];
    }

    /**
     * 七対子テンパイ（6対子+単騎1枚）をランダム生成する
     * @returns {number[]|null}
     */
    function generateChitoitsuTenpai() {
        const MAX_ATTEMPTS = 100;

        for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
            const hand = new Array(9).fill(0);

            // 9種から7種を選んで対子にする
            const available = [0, 1, 2, 3, 4, 5, 6, 7, 8];

            // Fisher-Yatesシャッフル
            for (let i = available.length - 1; i > 0; i--) {
                const j = Math.floor(Math.random() * (i + 1));
                [available[i], available[j]] = [available[j], available[i]];
            }
            const selected = available.slice(0, 7);

            // 7つの対子を配置
            for (const idx of selected) {
                hand[idx] = 2;
            }

            // ランダムに1つの対子から1枚抜いて単騎待ちにする
            const removeTarget = selected[Math.floor(Math.random() * 7)];
            hand[removeTarget] -= 1;

            // 合計13枚確認
            const total = hand.reduce((a, b) => a + b, 0);
            if (total !== 13) continue;

            // 待ちが存在することを確認
            const waits = findWaits(hand);
            if (waits.length >= 1) {
                return hand;
            }
        }

        return null;
    }

    /**
     * 順子を追加できるかチェック（各牌が4枚以内に収まるか）
     */
    function canAddShuntsu(hand, start) {
        return start <= 6 &&
            hand[start] < 4 &&
            hand[start + 1] < 4 &&
            hand[start + 2] < 4;
    }

    /**
     * 刻子を追加できるかチェック（追加後に4枚以内に収まるか）
     */
    function canAddKotsu(hand, idx) {
        return hand[idx] <= 1; // +3 しても最大4
    }

    /**
     * 和了形の14枚手牌をランダムに生成する
     * 各牌は最大4枚までの制約を厳守する
     * @returns {number[]|null}
     */
    function generateWinningHand() {
        const hand = new Array(9).fill(0);

        // 雀頭を選ぶ
        const head = Math.floor(Math.random() * 9);
        hand[head] += 2;

        // 4つのメンツをランダムに追加
        for (let m = 0; m < 4; m++) {
            const mentsuType = Math.random();
            let added = false;

            if (mentsuType < 0.5) {
                // 順子を優先的に試す
                const startOffset = Math.floor(Math.random() * 7);
                for (let attempt = 0; attempt < 7; attempt++) {
                    const s = (startOffset + attempt) % 7;
                    if (canAddShuntsu(hand, s)) {
                        hand[s] += 1;
                        hand[s + 1] += 1;
                        hand[s + 2] += 1;
                        added = true;
                        break;
                    }
                }
                // 順子が無理なら刻子を試す
                if (!added) {
                    const kotsuOffset = Math.floor(Math.random() * 9);
                    for (let attempt = 0; attempt < 9; attempt++) {
                        const k = (kotsuOffset + attempt) % 9;
                        if (canAddKotsu(hand, k)) {
                            hand[k] += 3;
                            added = true;
                            break;
                        }
                    }
                }
            } else {
                // 刻子を優先的に試す
                const kotsuOffset = Math.floor(Math.random() * 9);
                for (let attempt = 0; attempt < 9; attempt++) {
                    const k = (kotsuOffset + attempt) % 9;
                    if (canAddKotsu(hand, k)) {
                        hand[k] += 3;
                        added = true;
                        break;
                    }
                }
                // 刻子が無理なら順子を試す
                if (!added) {
                    const startOffset = Math.floor(Math.random() * 7);
                    for (let attempt = 0; attempt < 7; attempt++) {
                        const s = (startOffset + attempt) % 7;
                        if (canAddShuntsu(hand, s)) {
                            hand[s] += 1;
                            hand[s + 1] += 1;
                            hand[s + 2] += 1;
                            added = true;
                            break;
                        }
                    }
                }
            }

            if (!added) return null;
        }

        // 最終確認: 全ての牌が4枚以内
        for (let i = 0; i < 9; i++) {
            if (hand[i] > 4) return null;
        }

        // 合計14枚確認
        const total = hand.reduce((a, b) => a + b, 0);
        if (total !== 14) return null;

        // 和了形であることを確認
        if (!isWinning(hand)) return null;

        return hand;
    }

    /**
     * 手牌配列を表示用の牌番号リストに変換
     * @param {number[]} tiles
     * @returns {number[]} 牌番号のリスト (1-9)
     */
    function tilesToList(tiles) {
        const list = [];
        for (let i = 0; i < 9; i++) {
            for (let j = 0; j < tiles[i]; j++) {
                list.push(i + 1);
            }
        }
        return list;
    }

    return {
        isWinning,
        findWaits,
        generateTenpaiHand,
        tilesToList
    };
})();
