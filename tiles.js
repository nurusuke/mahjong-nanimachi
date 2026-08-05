/**
 * 麻雀牌画像レンダラー
 * FluffyStuff/riichi-mahjong-tiles (Public Domain) のSVG画像を使用
 */

const TileRenderer = (() => {
    const TILE_WIDTH = 56;
    const TILE_HEIGHT = 76;

    // 牌の種類に対応するファイル名プレフィックス
    const SUIT_PREFIX = {
        m: 'Man',
        p: 'Pin',
        s: 'Sou'
    };

    /**
     * 指定した種類・番号の牌HTMLを返す
     * @param {string} suit - 'm', 'p', 's'
     * @param {number} num - 1-9
     * @returns {string} HTML文字列
     */
    function render(suit, num) {
        const prefix = SUIT_PREFIX[suit] || 'Man';
        const filename = `tiles/${prefix}${num}.svg`;
        return `<img class="tile-img" src="${filename}" alt="${prefix}${num}" draggable="false">`;
    }

    return { render, TILE_WIDTH, TILE_HEIGHT };
})();
