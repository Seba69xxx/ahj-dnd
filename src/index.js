import './css/style.css';
import Board from './js/Board';

document.addEventListener('DOMContentLoaded', () => {
  const board = new Board(document.querySelector('#board'));
  board.init();
});