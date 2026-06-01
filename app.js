// DOM 요소 선택
const todoInput = document.getElementById('todo-input');
const addBtn = document.getElementById('add-btn');
const todoList = document.getElementById('todo-list');
const tabButtons = document.querySelectorAll('.tab-btn');
const currentDateDisplay = document.getElementById('current-date-display');
const prevDateBtn = document.getElementById('prev-date-btn');
const nextDateBtn = document.getElementById('next-date-btn');
const weeklyCalendar = document.getElementById('weekly-calendar');

// 로컬스토리지 키 설정
const STORAGE_KEY = 'minimal_todo_app_todos';

// Todo 데이터를 관리할 배열 선언 (로컬스토리지 연동)
let todos = loadTodosFromStorage();

// 현재 선택된 필터 상태 ('all', 'active', 'completed')
let currentFilter = 'all';

// 현재 선택 및 타겟팅된 기준 날짜 객체 관리
let currentDate = new Date();

// 요일 매핑 텍스트 배열 정의 (월요일 시작 기준 설정)
const WEEK_LABELS = ['월', '화', '수', '목', '금', '토', '일'];



// [Storage] 로컬스토리지 저장 함수
function saveTodosToStorage() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(todos));
}

// [Storage] 로컬스토리지 로드 함수
function loadTodosFromStorage() {
    const serializedData = localStorage.getItem(STORAGE_KEY);
    if (serializedData) {
        const parsedData = JSON.parse(serializedData);
        return parsedData.map(todo => ({ ...todo, isEditing: false }));
    }
    return [];
}

// Date 객체를 'YYYY-MM-DD' 형식의 문자열로 변환하는 헬퍼 함수
function formatDateString(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
}

// [Week Logic] 현재 선택된 일자가 포함된 주의 월요일부터 일요일까지의 Date 배열을 반환하는 함수
function getCurrentWeekDays(baseDate) {
    const currentDaySequence = baseDate.getDay(); // 0(일) ~ 6(토)
    
    // 일요일(0)을 7로 취급하여 월요일(1) 시작 기준으로 편차 계산
    const distanceToMonday = currentDaySequence === 0 ? -6 : 1 - currentDaySequence;
    
    const mondayObject = new Date(baseDate);
    mondayObject.setDate(baseDate.getDate() + distanceToMonday);

    const weekDaysArray = [];
    for (let i = 0; i < 7; i++) {
        const tempDate = new Date(mondayObject);
        tempDate.setDate(mondayObject.getDate() + i);
        weekDaysArray.push(tempDate);
    }
    return weekDaysArray;
}

// 상단 헤더 연/월 디스플레이 갱신 및 주간 달력 렌더링 함수
function renderWeeklyCalendar() {
    // 1. 헤더 년.월 표시 업데이트
    const year = currentDate.getFullYear();
    const month = String(currentDate.getMonth() + 1).padStart(2, '0');
    currentDateDisplay.textContent = `${year}. ${month}`;

    // 2. 주간 달력 그리드 영역 초기화
    weeklyCalendar.innerHTML = '';

    // 3. 현재 주차의 7일 Date 객체 배열 확보
    const targetWeekDays = getCurrentWeekDays(currentDate);
    const todayStr = formatDateString(new Date());
    const selectedDateStr = formatDateString(currentDate);

    // 4. 각 날짜 컴포넌트 생성 및 추가
    targetWeekDays.forEach((dateInstance, index) => {
        const dateStr = formatDateString(dateInstance);
        
        // 특정 날짜의 총 Todo 개수 산출
        const dayTodoCount = todos.filter(todo => todo.date === dateStr).length;

        // 버튼 컨테이너 아이템 빌드
        const dayItem = document.createElement('div');
        dayItem.className = 'day-item';
        
        // 오늘 날짜 및 선택된 날짜에 대한 스타일 분기 조건문
        if (dateStr === todayStr) dayItem.classList.add('today');
        if (dateStr === selectedDateStr) dayItem.classList.add('selected');

        // 내부에 들어갈 요일, 일자, 개수 배지 엘리먼트 세팅
        const labelSpan = document.createElement('span');
        labelSpan.className = 'day-label';
        labelSpan.textContent = WEEK_LABELS[index];

        const numberSpan = document.createElement('span');
        numberSpan.className = 'day-number';
        numberSpan.textContent = dateInstance.getDate();

        const countBadge = document.createElement('span');
        countBadge.className = 'todo-count-badge';
        countBadge.textContent = dayTodoCount;

        // 노드 조립 및 삽입
        dayItem.appendChild(labelSpan);
        dayItem.appendChild(numberSpan);
        dayItem.appendChild(countBadge);

        // 일간 날짜 클릭 이벤트 바인딩
        dayItem.addEventListener('click', () => {
            currentDate = dateInstance; // 전역 기준 날짜 변경
            renderWeeklyCalendar();     // 캘린더 컴포넌트 재추출
            renderTodos();              // 하단 목록 동기화
        });

        weeklyCalendar.appendChild(dayItem);
    });
}

// [Date Navigation] 주차 이동 제어 함수
function navigateWeek(weeksOffset) {
    currentDate.setDate(currentDate.getDate() + (weeksOffset * 7));
    renderWeeklyCalendar();
    renderTodos();
}

// [Create] 새로운 Todo 추가 함수
function addTodo() {
    const todoText = todoInput.value.trim();

    if (todoText === '') {
        alert('할 일을 입력해주세요!');
        return;
    }

    const newTodo = {
        id: Date.now(),
        text: todoText,
        completed: false,
        isEditing: false,
        date: formatDateString(currentDate) // 현재 선택 활성화된 날짜 타임스탬프 기록
    };

    todos.push(newTodo);
    
    saveTodosToStorage();
    renderWeeklyCalendar(); // 상단 개수 배지 최신화를 위해 캘린더 재생성
    renderTodos();

    todoInput.value = '';
    todoInput.focus();
}

// [Delete] Todo 삭제 함수
function deleteTodo(id) {
    if(confirm("해당 TODO를 삭제하시겠습니까?")) { // 직접 추가한 부분. [삭제 confirm 창 띄우기]
      todos = todos.filter(todo => todo.id !== id);
      saveTodosToStorage();
      renderWeeklyCalendar();
      renderTodos();
    }
    
}

// [Update] Todo 완료 토글 함수
function toggleComplete(id) {
    todos = todos.map(todo => 
        todo.id === id ? { ...todo, completed: !todo.completed } : todo
    );
    
    saveTodosToStorage();
    renderTodos();
}

// [Update] Todo 수정 모드 토글 함수
function toggleEditMode(id) {
    todos = todos.map(todo => 
        todo.id === id ? { ...todo, isEditing: !todo.isEditing } : todo
    );
    renderTodos();
}

// [Update] Todo 수정 내용 저장 함수
function saveEditTodo(id, newText) {
    const trimmedText = newText.trim();
    
    if (trimmedText === '') {
        alert('수정할 내용을 입력해주세요!');
        return;
    }

    todos = todos.map(todo => 
        todo.id === id ? { ...todo, text: trimmedText, isEditing: false } : todo
    );
    
    saveTodosToStorage();
    renderTodos();
}

// [Filter] 상태값 분기 탭 핸들러 함수
function changeFilter(e) {
    currentFilter = e.target.dataset.filter;

    tabButtons.forEach(btn => btn.classList.remove('active'));
    e.target.classList.add('active');

    renderTodos();
}

// [Read] 조건부 필터 파이프라인에 따른 Todo 리스트 렌더링 함수
function renderTodos() {
    todoList.innerHTML = '';

    const targetDateStr = formatDateString(currentDate);

    // 1차 필터링: 주간 캘린더에서 현재 눌려있는 날짜와 동일한 Todo 수집
    const dateFilteredTodos = todos.filter(todo => todo.date === targetDateStr);

    // 2차 필터링: 하단 진행률 상태 탭 기준 정합성 필터링
    const finalFilteredTodos = dateFilteredTodos.filter(todo => {
        if (currentFilter === 'active') return !todo.completed;
        if (currentFilter === 'completed') return todo.completed;
        return true;
    });

    finalFilteredTodos.forEach(todo => {
        const li = document.createElement('li');
        li.className = 'todo-item';
        if (todo.completed) {
            li.classList.add('completed');
        }

        if (todo.isEditing) {
            const editInput = document.createElement('input');
            editInput.type = 'text';
            editInput.className = 'edit-input';
            editInput.value = todo.text;
            
            editInput.addEventListener('keypress', (e) => {
                if (e.key === 'Enter') {
                    saveEditTodo(todo.id, editInput.value);
                }
            });

            li.appendChild(editInput);
        } else {
            const span = document.createElement('span');
            span.className = 'todo-text';
            span.textContent = todo.text;
            li.appendChild(span);
        }

        const btnGroup = document.createElement('div');
        btnGroup.className = 'btn-group';

        const completeBtn = document.createElement('button');
        completeBtn.className = 'complete-btn';
        completeBtn.textContent = todo.completed ? '취소' : '완료';
        completeBtn.addEventListener('click', () => toggleComplete(todo.id));

        const editBtn = document.createElement('button');
        editBtn.className = 'edit-btn';
        editBtn.textContent = todo.isEditing ? '저장' : '수정';
        // 수정 중에 완료, 삭제 버튼 비활성화하기 위해 아래로 해당 코드를 옮겼다가 click 이벤트 떄문에 다시 복구함.
        editBtn.addEventListener('click', () => {
            if (todo.isEditing) {
                const editInput = li.querySelector('.edit-input');
                saveEditTodo(todo.id, editInput.value);
            } else {
                toggleEditMode(todo.id);
            }
        });

        const deleteBtn = document.createElement('button');
        deleteBtn.className = 'delete-btn';
        deleteBtn.textContent = '삭제';
        deleteBtn.addEventListener('click', () => deleteTodo(todo.id));

        // 직접 구현한 부분. [수정 버튼만 보이기]
        if (todo.isEditing) {
            completeBtn.disabled=true;
            deleteBtn.disabled=true;
            completeBtn.style.display="none";
            deleteBtn.style.display="none";
        }
        // 직접 구현한 부분. [완료 버튼만 보이기]
        if (todo.completed) {
            editBtn.disabled=true;
            deleteBtn.disabled=true;
            editBtn.style.display="none";
            deleteBtn.style.display="none";

            // 직접 구현한 부분. [완료시각 추가하기]
            const completeTime = document.createElement('span');
            completeTime.innerText=new Date().toLocaleString();
            completeTime.style.paddingRight="5px";
            completeTime.style.fontSize="small";
            li.appendChild(completeTime);
        }

        btnGroup.appendChild(completeBtn);
        btnGroup.appendChild(editBtn);
        btnGroup.appendChild(deleteBtn);
        li.appendChild(btnGroup);
        todoList.appendChild(li);
    });
}

// 어플리케이션 초기 렌더링 구동
renderWeeklyCalendar();
renderTodos();

// 이벤트 리스너 바인딩
addBtn.addEventListener('click', addTodo);

todoInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
        addTodo();
    }
});

tabButtons.forEach(btn => {
    btn.addEventListener('click', changeFilter);
});

// 주차 증감 내비게이션 버튼 바인딩 (이전 주: -1, 다음 주: 1)
prevDateBtn.addEventListener('click', () => navigateWeek(-1));
nextDateBtn.addEventListener('click', () => navigateWeek(1));