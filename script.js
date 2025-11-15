// Calculator Variables
let display = document.getElementById('result');
let currentInput = '0';
let shouldResetDisplay = false;

// Chat Variables
let chats = [];
let currentChatId = null;
let contextMenuChatId = null;
let isContextMenuOpen = false;
let searchQuery = '';

// Initialize
document.addEventListener('DOMContentLoaded', function() {
    loadChats();
    updateDisplay();
    
    // Start with a default chat if none exists
    if (chats.length === 0) {
        startNewChat();
    }

    // Add event listeners to context menu buttons
    setupContextMenuListeners();
    
    // Setup search input listener
    setupSearchInput();
});

// Setup search input functionality
function setupSearchInput() {
    const searchInput = document.getElementById('searchInput');
    const searchBackspace = document.getElementById('searchBackspace');
    
    searchInput.addEventListener('input', function() {
        handleSearchInput();
    });
    
    // Show/hide backspace button based on input
    searchInput.addEventListener('focus', function() {
        if (this.value.length > 0) {
            searchBackspace.classList.add('visible');
        }
    });
    
    searchInput.addEventListener('blur', function() {
        setTimeout(() => {
            searchBackspace.classList.remove('visible');
        }, 200);
    });

    // Add keyboard event listener for normal backspace in search
    searchInput.addEventListener('keydown', function(event) {
        if (event.key === 'Backspace') {
            // Let the browser handle normal backspace behavior (one character at a time)
            // We'll update the search in the input event
        }
    });
}

// Handle search input changes
function handleSearchInput() {
    const searchInput = document.getElementById('searchInput');
    const searchBackspace = document.getElementById('searchBackspace');
    
    searchQuery = searchInput.value.toLowerCase().trim();
    
    // Show/hide backspace button
    if (searchQuery.length > 0) {
        searchBackspace.classList.add('visible');
    } else {
        searchBackspace.classList.remove('visible');
    }
    
    filterCalculations();
}

// Clear search input
function clearSearch() {
    const searchInput = document.getElementById('searchInput');
    const searchBackspace = document.getElementById('searchBackspace');
    
    searchInput.value = '';
    searchQuery = '';
    searchBackspace.classList.remove('visible');
    filterCalculations();
    searchInput.focus();
}

// Setup context menu event listeners
function setupContextMenuListeners() {
    document.getElementById('pinBtn').addEventListener('click', function(e) {
        e.stopPropagation();
        handlePinChat();
    });
    
    document.getElementById('renameBtn').addEventListener('click', function(e) {
        e.stopPropagation();
        handleRenameChat();
    });
    
    document.getElementById('deleteBtn').addEventListener('click', function(e) {
        e.stopPropagation();
        handleDeleteChat();
    });
}

// Search functionality
function filterCalculations() {
    renderChatList();
}

// Calculator Functions
function updateDisplay() {
    display.value = currentInput;
}

function appendToDisplay(value) {
    if (currentInput === '0' || shouldResetDisplay) {
        currentInput = value;
        shouldResetDisplay = false;
    } else {
        // Prevent multiple decimal points in a number
        if (value === '.' && currentInput.split(/[\+\-\*\/]/).pop().includes('.')) {
            return;
        }
        currentInput += value;
    }
    updateDisplay();
}

function clearDisplay() {
    currentInput = '0';
    updateDisplay();
}

function smartBackspace() {
    if (currentInput === '0' || currentInput.length <= 1) {
        currentInput = '0';
    } else {
        const lastChar = currentInput.slice(-1);
        
        if (['+', '-', '*', '/', '×', '÷'].includes(lastChar)) {
            const operators = ['+', '-', '*', '/', '×', '÷'];
            let lastOperatorIndex = -1;
            
            for (let i = currentInput.length - 2; i >= 0; i--) {
                if (operators.includes(currentInput[i])) {
                    lastOperatorIndex = i;
                    break;
                }
            }
            
            if (lastOperatorIndex === -1) {
                currentInput = currentInput.slice(0, -1);
            } else {
                currentInput = currentInput.slice(0, lastOperatorIndex + 1);
            }
        } else {
            currentInput = currentInput.slice(0, -1);
        }
    }
    updateDisplay();
}

function toggleSign() {
    if (currentInput !== '0') {
        if (currentInput.startsWith('-')) {
            currentInput = currentInput.substring(1);
        } else {
            currentInput = '-' + currentInput;
        }
        updateDisplay();
    }
}

function calculatePercentage() {
    try {
        let expression = currentInput.replace(/×/g, '*').replace(/÷/g, '/');
        const result = (eval(expression) / 100).toString();
        
        // Save percentage calculation to current chat
        if (currentChatId) {
            saveToChat(currentChatId, expression + '%', result);
        }
        
        currentInput = result;
        updateDisplay();
    } catch (error) {
        showError();
    }
}

function calculate() {
    try {
        let expression = currentInput.replace(/×/g, '*').replace(/÷/g, '/');
        
        // Prevent evaluation of expressions ending with operators
        if (/[\+\-\*\/]$/.test(expression)) {
            showError();
            return;
        }
        
        const result = eval(expression).toString();
        
        // Save calculation to current chat - ENHANCED: Saves both input and output
        if (currentChatId) {
            saveToChat(currentChatId, expression, result);
        }
        
        currentInput = result;
        shouldResetDisplay = true;
        updateDisplay();
    } catch (error) {
        showError();
    }
}

function showError() {
    currentInput = 'Error';
    updateDisplay();
    setTimeout(() => {
        clearDisplay();
    }, 1500);
}

// Chat Functions
function toggleChatSidebar() {
    const sidebar = document.getElementById('chatSidebar');
    const overlay = document.getElementById('overlay');
    sidebar.classList.toggle('active');
    overlay.classList.toggle('active');
    
    // Clear search when closing sidebar
    if (!sidebar.classList.contains('active')) {
        document.getElementById('searchInput').value = '';
        searchQuery = '';
        document.getElementById('searchBackspace').classList.remove('visible');
        closeContextMenu();
    }
}

function startNewChat() {
    const chatId = 'chat_' + Date.now();
    const chatName = 'Chat ' + (chats.length + 1);
    
    const newChat = {
        id: chatId,
        name: chatName,
        pinned: false,
        calculations: [],
        createdAt: new Date(),
        lastActive: new Date()
    };
    
    chats.unshift(newChat);
    currentChatId = chatId;
    saveChats();
    renderChatList();
    clearDisplay();
}

function loadChats() {
    const saved = localStorage.getItem('calculatorChats');
    if (saved) {
        try {
            chats = JSON.parse(saved);
            // Convert date strings back to Date objects
            chats.forEach(chat => {
                chat.createdAt = new Date(chat.createdAt);
                chat.lastActive = new Date(chat.lastActive);
                if (chat.calculations) {
                    chat.calculations.forEach(calc => {
                        calc.timestamp = new Date(calc.timestamp);
                    });
                }
            });
        } catch (e) {
            console.error('Error loading chats:', e);
            chats = [];
        }
    }
    
    if (chats.length > 0) {
        // Find the most recently active chat
        const mostRecentChat = chats.reduce((latest, chat) => {
            return chat.lastActive > latest.lastActive ? chat : latest;
        });
        currentChatId = mostRecentChat.id;
    }
    
    renderChatList();
}

function saveChats() {
    try {
        localStorage.setItem('calculatorChats', JSON.stringify(chats));
    } catch (e) {
        console.error('Error saving chats:', e);
    }
}

function saveToChat(chatId, expression, result) {
    const chat = chats.find(c => c.id === chatId);
    if (chat) {
        if (!chat.calculations) {
            chat.calculations = [];
        }
        
        // Save both input expression and output result
        const calculation = {
            expression: expression,
            result: result,
            timestamp: new Date()
        };
        
        chat.calculations.unshift(calculation);
        chat.lastActive = new Date();
        
        // Keep only last 100 calculations per chat
        if (chat.calculations.length > 100) {
            chat.calculations = chat.calculations.slice(0, 100);
        }
        
        saveChats();
        renderChatList();
    }
}

function renderChatList() {
    const chatList = document.getElementById('chatList');
    
    if (chats.length === 0) {
        chatList.innerHTML = `
            <div class="empty-chat">
                <p>No chats yet</p>
                <p style="font-size: 14px; margin-top: 10px;">Click the star to start a new chat</p>
            </div>
        `;
        return;
    }
    
    // Filter chats based on search query
    let filteredChats = chats;
    if (searchQuery) {
        filteredChats = chats.filter(chat => 
            chat.calculations && chat.calculations.some(calc => 
                calc.expression.toLowerCase().includes(searchQuery) ||
                calc.result.toLowerCase().includes(searchQuery) ||
                chat.name.toLowerCase().includes(searchQuery)
            )
        );
    }
    
    // Sort chats: pinned first, then by last active date
    const sortedChats = [...filteredChats].sort((a, b) => {
        if (a.pinned && !b.pinned) return -1;
        if (!a.pinned && b.pinned) return 1;
        return new Date(b.lastActive) - new Date(a.lastActive);
    });
    
    chatList.innerHTML = '';
    
    if (sortedChats.length === 0) {
        chatList.innerHTML = `
            <div class="no-results">
                <p>No results found for "${searchQuery}"</p>
                <p style="font-size: 12px; margin-top: 10px;">Try different search terms</p>
            </div>
        `;
        return;
    }
    
    sortedChats.forEach(chat => {
        const chatItem = document.createElement('div');
        chatItem.className = `chat-item ${chat.pinned ? 'pinned' : ''}`;
        chatItem.setAttribute('data-chat-id', chat.id);
        
        const isCurrentChat = chat.id === currentChatId;
        const lastCalc = chat.calculations && chat.calculations.length > 0 ? chat.calculations[0] : null;
        
        // Filter calculations for this chat based on search
        let filteredCalculations = chat.calculations || [];
        if (searchQuery) {
            filteredCalculations = filteredCalculations.filter(calc => 
                calc.expression.toLowerCase().includes(searchQuery) ||
                calc.result.toLowerCase().includes(searchQuery)
            );
        }
        
        chatItem.innerHTML = `
            <div class="chat-name">
                ${chat.name}
                ${isCurrentChat ? '<span class="current-chat-indicator">● Current</span>' : ''}
            </div>
            <div class="chat-info">
                ${lastCalc ? `Last: ${lastCalc.expression} = ${lastCalc.result}` : 'No calculations yet'}
            </div>
            <div class="chat-calculations">
                ${filteredCalculations.length} calculations • 
                ${new Date(chat.lastActive).toLocaleDateString()}
            </div>
            ${filteredCalculations.length > 0 ? `
                <div class="calculation-history">
                    ${filteredCalculations.slice(0, 3).map(calc => `
                        <div class="calculation-item">
                            <div class="calculation-expression">${calc.expression}</div>
                            <div class="calculation-result">= ${calc.result}</div>
                        </div>
                    `).join('')}
                    ${filteredCalculations.length > 3 ? `<div style="text-align: center; color: #888; font-size: 12px; margin-top: 5px;">... and ${filteredCalculations.length - 3} more</div>` : ''}
                </div>
            ` : ''}
        `;
        
        // FIXED: Click to switch to this chat - now properly working
        chatItem.addEventListener('click', function(e) {
            // Don't switch if context menu is open or if click was on context menu
            if (!isContextMenuOpen && !e.target.closest('.context-menu')) {
                switchToChat(chat.id);
                // Close sidebar only if not searching
                if (!searchQuery) {
                    toggleChatSidebar();
                }
            }
        });
        
        // Long press for context menu
        let pressTimer;
        
        const startPress = function(e) {
            pressTimer = setTimeout(() => {
                showContextMenu(e, chat.id);
            }, 500);
        };
        
        const endPress = function() {
            clearTimeout(pressTimer);
        };
        
        chatItem.addEventListener('touchstart', startPress);
        chatItem.addEventListener('touchend', endPress);
        chatItem.addEventListener('touchmove', endPress);
        
        chatItem.addEventListener('mousedown', startPress);
        chatItem.addEventListener('mouseup', endPress);
        chatItem.addEventListener('mouseleave', endPress);
        
        chatList.appendChild(chatItem);
    });
}

function showContextMenu(event, chatId) {
    event.preventDefault();
    event.stopPropagation();
    
    isContextMenuOpen = true;
    contextMenuChatId = chatId;
    const contextMenu = document.getElementById('contextMenu');
    
    // Position context menu at the cursor position
    const x = event.clientX || (event.touches && event.touches[0].clientX) || 100;
    const y = event.clientY || (event.touches && event.touches[0].clientY) || 100;
    
    contextMenu.style.left = (x - 10) + 'px';
    contextMenu.style.top = (y - 10) + 'px';
    contextMenu.classList.add('active');
    
    // Close context menu when clicking elsewhere
    setTimeout(() => {
        const closeHandler = function(e) {
            if (!contextMenu.contains(e.target)) {
                closeContextMenu();
            }
        };
        document.addEventListener('click', closeHandler);
        document.addEventListener('touchstart', closeHandler);
    }, 100);
}

function closeContextMenu() {
    const contextMenu = document.getElementById('contextMenu');
    contextMenu.classList.remove('active');
    contextMenuChatId = null;
    isContextMenuOpen = false;
}

// Context Menu Handlers
function handlePinChat() {
    if (!contextMenuChatId) return;
    
    const chat = chats.find(c => c.id === contextMenuChatId);
    if (chat) {
        chat.pinned = !chat.pinned;
        saveChats();
        renderChatList();
    }
    closeContextMenu();
}

function handleRenameChat() {
    if (!contextMenuChatId) return;
    
    const chat = chats.find(c => c.id === contextMenuChatId);
    if (chat) {
        const newName = prompt('Enter new chat name:', chat.name);
        if (newName && newName.trim() !== '') {
            chat.name = newName.trim();
            saveChats();
            renderChatList();
        }
    }
    closeContextMenu();
}

function handleDeleteChat() {
    if (!contextMenuChatId) return;
    
    const chat = chats.find(c => c.id === contextMenuChatId);
    if (chat) {
        if (confirm(`Are you sure you want to delete "${chat.name}"? This will remove all ${chat.calculations ? chat.calculations.length : 0} calculations in this chat.`)) {
            chats = chats.filter(c => c.id !== contextMenuChatId);
            if (currentChatId === contextMenuChatId) {
                currentChatId = chats.length > 0 ? chats[0].id : null;
                if (!currentChatId && chats.length > 0) {
                    currentChatId = chats[0].id;
                } else if (!currentChatId) {
                    startNewChat();
                }
            }
            saveChats();
            renderChatList();
        }
    }
    closeContextMenu();
}

function switchToChat(chatId) {
    currentChatId = chatId;
    const chat = chats.find(c => c.id === chatId);
    if (chat) {
        chat.lastActive = new Date();
        saveChats();
    }
    clearDisplay();
    renderChatList();
    
    // Show success message or visual feedback
    console.log(`Switched to chat: ${chat ? chat.name : 'Unknown'}`);
}

// Keyboard support
document.addEventListener('keydown', function(event) {
    const key = event.key;
    
    // Check if search input is focused
    const searchInput = document.getElementById('searchInput');
    if (document.activeElement === searchInput) {
        // Let the browser handle normal backspace behavior in search (one character at a time)
        return;
    }
    
    // Prevent default for calculator keys when not in search
    if ('0123456789.+-*/%=EscapeBackspace%'.includes(key)) {
        event.preventDefault();
    }
    
    if (key >= '0' && key <= '9') {
        appendToDisplay(key);
    } else if (key === '.') {
        appendToDisplay('.');
    } else if (key === '+') {
        appendToDisplay('+');
    } else if (key === '-') {
        appendToDisplay('-');
    } else if (key === '*') {
        appendToDisplay('×');
    } else if (key === '/') {
        appendToDisplay('÷');
    } else if (key === 'Enter' || key === '=') {
        calculate();
    } else if (key === 'Escape' || key === 'Delete') {
        clearDisplay();
    } else if (key === '%') {
        calculatePercentage();
    } else if (key === 'Backspace') {
        smartBackspace();
    }
});

// Button click animations
document.querySelectorAll('.btn').forEach(button => {
    button.addEventListener('click', function(event) {
        // Add ripple effect
        const ripple = document.createElement('span');
        const rect = this.getBoundingClientRect();
        const size = Math.max(rect.width, rect.height);
        const x = event.clientX - rect.left - size / 2;
        const y = event.clientY - rect.top - size / 2;
        
        ripple.style.width = ripple.style.height = size + 'px';
        ripple.style.left = x + 'px';
        ripple.style.top = y + 'px';
        ripple.classList.add('ripple');
        
        this.appendChild(ripple);
        
        setTimeout(() => {
            ripple.remove();
        }, 600);
    });
});
