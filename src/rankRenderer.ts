import type { Marble } from './marble';
import type { WinnerRange } from './options';
import type { RenderParameters } from './rouletteRenderer';
import type { Rect } from './types/rect.type';
import type { MouseEventArgs, UIObject } from './UIObject';
import { bound } from './utils/bound.decorator';
import { pickLastUniqueWinners } from './utils/utils';

export class RankRenderer implements UIObject {
  private _currentY = 0;
  private _targetY = 0;
  private rowHeight = 24;
  private visibleRows = 1;
  private _userMoved = 0;
  private _currentWinner = -1;
  private maxY = 0;
  private standings: Marble[] = [];
  private winnerRange: WinnerRange = { start: 0, end: 0 };
  private rankFromLast = false;
  private winnerRevealPending = false;
  private useUniqueWinnerSelection = false;
  private result: Marble[] | null = null;
  private messageHandler?: (msg: string) => void;

  @bound
  onWheel(e: WheelEvent) {
    this._targetY = Math.max(0, Math.min(this.maxY, this._targetY + e.deltaY));
    this._userMoved = 2000;
  }

  @bound
  onDblClick(e?: MouseEventArgs) {
    if (e && !this.winnerRevealPending) {
      if (navigator.clipboard) {
        const ordered = this.standings;
        const tsv = ordered.map((marble, index) =>
          [this.displayRank(index, ordered.length), marble.name, this.isWinningRank(index, marble) ? '☆' : ''].join('\t')
        );

        tsv.unshift(['Rank', 'Name', 'Winner'].join('\t'));

        navigator.clipboard.writeText(tsv.join('\n')).then(() => {
          if (this.messageHandler) {
            this.messageHandler('The result has been copied');
          }
        });
      }
    }
  }

  private isWinningRank(rank: number, marble: Marble) {
    if (this.useUniqueWinnerSelection) return this.result?.includes(marble) ?? false;
    return rank >= this.winnerRange.start && rank <= this.winnerRange.end;
  }

  private displayRank(index: number, total: number) {
    return this.rankFromLast ? total - index : index + 1;
  }

  onMessage(func: (msg: string) => void) {
    this.messageHandler = func;
  }

  render(
    ctx: CanvasRenderingContext2D,
    { stage, winners, marbles, winnerRange, rankFromLast, hasMultipleEntries, isRunning, finalRoster, winnerRevealSeconds, result }: RenderParameters,
    width: number,
    height: number
  ) {
    const finishingOrder = [...winners, ...marbles];
    this.useUniqueWinnerSelection = rankFromLast && hasMultipleEntries;
    const standings = this.useUniqueWinnerSelection
      ? pickLastUniqueWinners(finishingOrder, finishingOrder.length).reverse()
      : finishingOrder;
    const activeEntries = new Set(marbles);
    const firstActive = standings.findIndex((marble) => activeEntries.has(marble));
    const finishCount = firstActive < 0 ? standings.length : firstActive;
    const total = standings.length;
    const panelWidth = Math.min(148, width * 0.24);
    const x = width - panelWidth - 8;
    const y = 8;
    const headerHeight = 40;
    const lateRace = rankFromLast && isRunning && marbles.length <= Math.max(12, winnerRange.end - winnerRange.start + 3);
    const rowLimit = 5;
    this.visibleRows = Math.max(1, Math.min(rowLimit, Math.floor((height * (lateRace ? 0.6 : 0.45) - headerHeight) / this.rowHeight)));
    const listHeight = Math.min(total, this.visibleRows) * this.rowHeight;
    this.maxY = Math.max(0, total - this.visibleRows) * this.rowHeight;
    const scroll = Math.min(this.maxY, this._currentY);
    this._currentWinner = finishCount;

    this.standings = standings;
    this.winnerRange = winnerRange;
    this.rankFromLast = rankFromLast;
    this.result = result;
    this.winnerRevealPending = winnerRevealSeconds !== null;
    if (!total || finalRoster) return;
    if (stage.finishCorridor && (result || this.winnerRevealPending || !isRunning || marbles.length === 2)) return;

    ctx.save();
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#151619ef';
    ctx.strokeStyle = '#645740';
    ctx.beginPath();
    ctx.roundRect(x, y, panelWidth, headerHeight + listHeight + 8, 13);
    ctx.fill();
    ctx.stroke();
    ctx.textAlign = 'left';
    ctx.font = '600 13px "Malgun Gothic", sans-serif';
    ctx.fillStyle = '#c8d8e8';
    ctx.fillText(lateRace ? '결승 순위' : '완주', x + 10, y + 14);
    ctx.font = '700 15px "Bahnschrift", sans-serif';
    ctx.fillStyle = '#f2f7fc';
    ctx.textAlign = 'right';
    ctx.fillText(`${finishCount} / ${total}`, x + panelWidth - 10, y + 14, Math.max(1, panelWidth - 43));

    const trackWidth = panelWidth - 24;
    ctx.fillStyle = '#26384b';
    ctx.fillRect(x + 12, y + 28, trackWidth, 3);
    ctx.fillStyle = '#efcc8c';
    ctx.fillRect(x + 12, y + 28, (trackWidth * finishCount) / total, 3);

    ctx.beginPath();
    ctx.rect(x + 4, y + headerHeight, panelWidth - 8, listHeight);
    ctx.clip();
    const first = Math.floor(scroll / this.rowHeight);
    const last = Math.min(total, first + this.visibleRows + 1);
    for (let rank = first; rank < last; rank++) {
      const marble = standings[rank];
      const rowY = y + headerHeight + rank * this.rowHeight - scroll;
      const winning = this.isWinningRank(rank, marble);
      const badgeWidth = rankFromLast ? 34 : 24;
      const dotX = x + badgeWidth + 11;
      ctx.fillStyle = winning ? '#32291d' : '#1f2226';
      ctx.beginPath();
      ctx.roundRect(x + 8, rowY + 3, panelWidth - 16, this.rowHeight - 5, 6);
      ctx.fill();
      ctx.font = '700 14px "Bahnschrift", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = winning ? '#ffe09a' : '#9fb4c9';
      const number = this.displayRank(rank, total);
      const hideWinner = rankFromLast && number === 1 && this.winnerRevealPending;
      const lastTwo = rankFromLast && isRunning && marbles.length === 2 && rank >= finishCount;
      const rankLabel = hideWinner || lastTwo ? '—' : rankFromLast ? `${number}등` : String(number);
      ctx.fillText(rankLabel, x + 8 + badgeWidth / 2, rowY + this.rowHeight / 2, badgeWidth);
      ctx.fillStyle = `hsl(${marble.hue} 84% 67%)`;
      ctx.beginPath();
      ctx.arc(dotX, rowY + this.rowHeight / 2, 2.5, 0, 2 * Math.PI);
      ctx.fill();
      ctx.textAlign = 'left';
      ctx.font = '600 13px "Malgun Gothic", sans-serif';
      ctx.fillStyle = '#e7f0fa';
      ctx.fillText(hideWinner ? '공개 대기' : marble.name, dotX + 7, rowY + this.rowHeight / 2, Math.max(1, x + panelWidth - dotX - 18));
    }
    ctx.restore();
  }

  update(deltaTime: number) {
    if (this._currentWinner === -1) {
      return;
    }
    if (this._userMoved > 0) {
      this._userMoved -= deltaTime;
    } else {
      this._targetY = Math.min(this.maxY, Math.max(0, this._currentWinner - 2) * this.rowHeight);
    }
    if (this._currentY !== this._targetY) {
      this._currentY += (this._targetY - this._currentY) * (deltaTime / 250);
    }
    if (Math.abs(this._currentY - this._targetY) < 1) {
      this._currentY = this._targetY;
    }
  }

  getBoundingBox(): Rect | null {
    return null;
  }
}
