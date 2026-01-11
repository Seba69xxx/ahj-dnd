export default class Board {
  constructor(container) {
    this.container = container;
    this.state = JSON.parse(localStorage.getItem('trello-state')) || [
      { title: 'TODO', cards: [] },
      { title: 'IN PROGRESS', cards: [] },
      { title: 'DONE', cards: [] }
    ];
    this.draggedEl = null;
    this.ghostEl = null;
    this.originalEl = null;
    this.shiftX = 0;
    this.shiftY = 0;
  }

  init() {
    this.render();
    this.addEventListeners();
  }

  saveState() {
    const columns = this.container.querySelectorAll('.column');
    this.state = [];
    columns.forEach(col => {
      const title = col.querySelector('.column-header').textContent;
      const cards = [];
      col.querySelectorAll('.card:not(.dragged):not(.ghost)').forEach(card => {
        cards.push(card.textContent.replace('×', ''));
      });
      this.state.push({ title, cards });
    });
    localStorage.setItem('trello-state', JSON.stringify(this.state));
  }

  render() {
    this.container.innerHTML = '';
    this.state.forEach(columnData => {
      const column = document.createElement('div');
      column.classList.add('column');
      
      column.innerHTML = `
        <div class="column-header">${columnData.title}</div>
        <div class="cards-list"></div>
        <div class="add-card-wrapper">
          <div class="add-btn">+ Add another card</div>
          <div class="add-form">
            <textarea class="textarea" placeholder="Enter a title for this card..." rows="3"></textarea>
            <div class="actions">
              <button class="submit-btn">Add Card</button>
              <button class="cancel-btn">×</button>
            </div>
          </div>
        </div>
      `;

      const list = column.querySelector('.cards-list');
      columnData.cards.forEach(text => {
        const card = this.createCardElement(text);
        list.appendChild(card);
      });

      this.container.appendChild(column);
    });
  }

  createCardElement(text) {
    const card = document.createElement('div');
    card.classList.add('card');
    card.textContent = text;
    
    const deleteBtn = document.createElement('div');
    deleteBtn.classList.add('delete-btn');
    deleteBtn.textContent = '×';
    
    deleteBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      card.remove();
      this.saveState();
    });

    card.appendChild(deleteBtn);
    return card;
  }

  addEventListeners() {
    // Add Card Logic
    this.container.addEventListener('click', (e) => {
      if (e.target.classList.contains('add-btn')) {
        const wrapper = e.target.closest('.add-card-wrapper');
        e.target.style.display = 'none';
        wrapper.querySelector('.add-form').classList.add('active');
        wrapper.querySelector('.textarea').focus();
      }

      if (e.target.classList.contains('cancel-btn')) {
        const wrapper = e.target.closest('.add-card-wrapper');
        wrapper.querySelector('.add-form').classList.remove('active');
        wrapper.querySelector('.add-btn').style.display = 'block';
        wrapper.querySelector('.textarea').value = '';
      }

      if (e.target.classList.contains('submit-btn')) {
        const wrapper = e.target.closest('.add-card-wrapper');
        const textarea = wrapper.querySelector('.textarea');
        const text = textarea.value.trim();
        
        if (text) {
          const column = wrapper.closest('.column');
          const list = column.querySelector('.cards-list');
          list.appendChild(this.createCardElement(text));
          this.saveState();
          
          textarea.value = '';
          wrapper.querySelector('.add-form').classList.remove('active');
          wrapper.querySelector('.add-btn').style.display = 'block';
        }
      }
    });

    // DnD Logic
    this.container.addEventListener('mousedown', this.onMouseDown.bind(this));
    document.addEventListener('mousemove', this.onMouseMove.bind(this));
    document.addEventListener('mouseup', this.onMouseUp.bind(this));
  }

  onMouseDown(e) {
    if (e.target.classList.contains('delete-btn') || e.target.closest('.add-card-wrapper')) {
      return;
    }

    const card = e.target.closest('.card');
    if (!card) return;

    e.preventDefault();
    this.originalEl = card;
    const rect = card.getBoundingClientRect();
    
    this.shiftX = e.clientX - rect.left;
    this.shiftY = e.clientY - rect.top;

    this.ghostEl = document.createElement('div');
    this.ghostEl.classList.add('ghost');
    this.ghostEl.style.height = `${rect.height}px`;
    this.ghostEl.style.width = `${rect.width}px`;

    card.parentNode.insertBefore(this.ghostEl, card);

    this.draggedEl = card.cloneNode(true);
    this.draggedEl.classList.add('dragged');
    this.draggedEl.style.width = `${rect.width}px`;
    this.draggedEl.style.height = `${rect.height}px`;
    
    document.body.appendChild(this.draggedEl);
    
    this.originalEl.style.display = 'none';
    this.moveAt(e.pageX, e.pageY);
    document.body.classList.add('grabbing');
  }

  onMouseMove(e) {
    if (!this.draggedEl) return;
    this.moveAt(e.pageX, e.pageY);

    this.draggedEl.style.display = 'none';
    const elemBelow = document.elementFromPoint(e.clientX, e.clientY);
    this.draggedEl.style.display = 'block';

    if (!elemBelow) return;

    const list = elemBelow.closest('.cards-list');
    const cardBelow = elemBelow.closest('.card');

    if (list) {
      if (cardBelow && cardBelow !== this.ghostEl) {
        const { top, height } = cardBelow.getBoundingClientRect();
        if (e.clientY < top + height / 2) {
          list.insertBefore(this.ghostEl, cardBelow);
        } else {
          list.insertBefore(this.ghostEl, cardBelow.nextElementSibling);
        }
      } else if (list.children.length === 0 || !cardBelow) {
        list.appendChild(this.ghostEl);
      }
    }
  }

  onMouseUp() {
    if (!this.draggedEl) return;

    this.ghostEl.parentNode.insertBefore(this.originalEl, this.ghostEl);
    this.originalEl.style.display = 'block';
    this.ghostEl.remove();
    this.draggedEl.remove();

    this.draggedEl = null;
    this.ghostEl = null;
    this.originalEl = null;
    document.body.classList.remove('grabbing');
    
    this.saveState();
  }

  moveAt(pageX, pageY) {
    this.draggedEl.style.left = `${pageX - this.shiftX}px`;
    this.draggedEl.style.top = `${pageY - this.shiftY}px`;
  }
}