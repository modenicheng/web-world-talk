import { mountResults, resultsMarkup } from './results';

const board = document.querySelector<HTMLElement>('#board')!;
board.innerHTML = resultsMarkup();
mountResults(board);
