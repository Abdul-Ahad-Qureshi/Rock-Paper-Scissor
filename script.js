        // Storage simulation for this environment (will use localStorage when deployed)
        const storage = {
            data: {},
            getItem(key) {
                return this.data[key] || null;
            },
            setItem(key, value) {
                this.data[key] = value;
            },
            removeItem(key) {
                delete this.data[key];
            }
        };

        // Use localStorage if available, otherwise use our simulation
        const appStorage = typeof(Storage) !== "undefined" ? localStorage : storage;

        // Initialize some demo users if storage is empty
        if (!appStorage.getItem('users')) {
            const demoUsers = {

            };
            appStorage.setItem('users', JSON.stringify(demoUsers));
        }

        let currentUser = null;
        let aiMemory = [];

        // Sound effects (using Web Audio API)
        const audioContext = new (window.AudioContext || window.webkitAudioContext)();
        
        function playSound(type) {
            const oscillator = audioContext.createOscillator();
            const gainNode = audioContext.createGain();
            
            oscillator.connect(gainNode);
            gainNode.connect(audioContext.destination);
            
            switch(type) {
                case 'win':
                    oscillator.frequency.value = 800;
                    gainNode.gain.value = 0.3;
                    break;
                case 'lose':
                    oscillator.frequency.value = 300;
                    gainNode.gain.value = 0.3;
                    break;
                case 'draw':
                    oscillator.frequency.value = 500;
                    gainNode.gain.value = 0.3;
                    break;
                case 'click':
                    oscillator.frequency.value = 600;
                    gainNode.gain.value = 0.1;
                    break;
            }
            
            oscillator.start();
            oscillator.stop(audioContext.currentTime + 0.1);
        }

        // Dark mode
        function toggleDarkMode() {
            document.body.classList.toggle('dark-mode');
            const isDarkMode = document.body.classList.contains('dark-mode');
            appStorage.setItem('darkMode', isDarkMode);
            document.querySelector('.dark-mode-toggle').textContent = isDarkMode ? '☀️' : '🌙';
        }

        // Load dark mode preference
        if (appStorage.getItem('darkMode') === 'true') {
            document.body.classList.add('dark-mode');
            document.querySelector('.dark-mode-toggle').textContent = '☀️';
        }

        // Authentication
        function toggleAuthForm() {
            const loginForm = document.getElementById('loginForm');
            const signupForm = document.getElementById('signupForm');
            
            if (loginForm.style.display === 'none') {
                loginForm.style.display = 'block';
                signupForm.style.display = 'none';
            } else {
                loginForm.style.display = 'none';
                signupForm.style.display = 'block';
            }
        }

        function handleSignup(event) {
            event.preventDefault();
            
            const username = document.getElementById('signupUsername').value;
            const password = document.getElementById('signupPassword').value;
            const confirmPassword = document.getElementById('confirmPassword').value;
            const errorDiv = document.getElementById('signupError');
            const successDiv = document.getElementById('signupSuccess');
            
            errorDiv.textContent = '';
            successDiv.textContent = '';
            
            if (password !== confirmPassword) {
                errorDiv.textContent = 'Passwords do not match!';
                return;
            }
            
            const users = JSON.parse(appStorage.getItem('users') || '{}');
            
            if (users[username]) {
                errorDiv.textContent = 'Username already exists!';
                return;
            }
            
            users[username] = {
                password: password,
                stats: {
                    wins: 0,
                    losses: 0,
                    draws: 0,
                    history: [],
                    streak: 0,
                    maxStreak: 0
                }
            };
            
            appStorage.setItem('users', JSON.stringify(users));
            successDiv.textContent = 'Account created successfully! Please login.';
            
            setTimeout(() => toggleAuthForm(), 1500);
        }

        function handleLogin(event) {
            event.preventDefault();
            
            const username = document.getElementById('loginUsername').value;
            const password = document.getElementById('loginPassword').value;
            const errorDiv = document.getElementById('loginError');
            
            errorDiv.textContent = '';
            
            const users = JSON.parse(appStorage.getItem('users') || '{}');
            
            if (!users[username] || users[username].password !== password) {
                errorDiv.textContent = 'Invalid username or password!';
                return;
            }
            
            currentUser = username;
            appStorage.setItem('currentUser', username);
            aiMemory = users[username].stats.history.slice(-10).map(h => h.playerChoice);
            
            showGame();
        }

        function logout() {
            currentUser = null;
            appStorage.removeItem('currentUser');
            aiMemory = [];
            document.getElementById('authSection').style.display = 'block';
            document.getElementById('gameSection').style.display = 'none';
            document.getElementById('loginUsername').value = '';
            document.getElementById('loginPassword').value = '';
        }

        function showGame() {
            document.getElementById('authSection').style.display = 'none';
            document.getElementById('gameSection').style.display = 'block';
            document.getElementById('displayUsername').textContent = `👤 ${currentUser}`;
            updateStats();
            updateHistory();
        }

        // Game Logic
        const choices = ['rock', 'paper', 'scissors'];
        const emojis = {
            rock: '✊',
            paper: '✋',
            scissors: '✌️'
        };

        function getAIChoice() {
            // Intelligent AI that learns from player patterns
            if (aiMemory.length >= 3) {
                // Analyze patterns
                const patterns = {};
                
                for (let i = 0; i < aiMemory.length - 1; i++) {
                    const pattern = aiMemory.slice(i, i + 2).join('-');
                    const next = aiMemory[i + 2];
                    if (next) {
                        if (!patterns[pattern]) patterns[pattern] = {};
                        patterns[pattern][next] = (patterns[pattern][next] || 0) + 1;
                    }
                }
                
                // Try to predict based on last two moves
                const lastPattern = aiMemory.slice(-2).join('-');
                if (patterns[lastPattern]) {
                    const predictions = patterns[lastPattern];
                    let predicted = Object.keys(predictions).reduce((a, b) => 
                        predictions[a] > predictions[b] ? a : b
                    );
                    
                    // Counter the predicted move (with some randomness)
                    if (Math.random() > 0.25) { // 75% chance to use prediction
                        if (predicted === 'rock') return 'paper';
                        if (predicted === 'paper') return 'scissors';
                        if (predicted === 'scissors') return 'rock';
                    }
                }
            }
            
            // Fallback to weighted random based on frequency analysis
            if (aiMemory.length > 0) {
                const frequency = { rock: 0, paper: 0, scissors: 0 };
                aiMemory.forEach(choice => frequency[choice]++);
                
                // Find most common choice
                const mostCommon = Object.keys(frequency).reduce((a, b) => 
                    frequency[a] > frequency[b] ? a : b
                );
                
                // Counter the most common choice (with randomness)
                if (Math.random() > 0.4) { // 60% chance
                    if (mostCommon === 'rock') return 'paper';
                    if (mostCommon === 'paper') return 'scissors';
                    if (mostCommon === 'scissors') return 'rock';
                }
            }
            
            // Random choice as fallback
            return choices[Math.floor(Math.random() * choices.length)];
        }

        function determineWinner(player, ai) {
            if (player === ai) return 'draw';
            
            if (
                (player === 'rock' && ai === 'scissors') ||
                (player === 'paper' && ai === 'rock') ||
                (player === 'scissors' && ai === 'paper')
            ) {
                return 'win';
            }
            
            return 'lose';
        }

        function play(playerChoice) {
            playSound('click');
            
            // Highlight selected choice
            document.querySelectorAll('.choice-btn').forEach(btn => {
                btn.classList.remove('selected');
            });
            document.querySelector(`[data-choice="${playerChoice}"]`).classList.add('selected');
            
            const aiChoice = getAIChoice();
            const result = determineWinner(playerChoice, aiChoice);
            
            // Update AI memory
            aiMemory.push(playerChoice);
            if (aiMemory.length > 10) aiMemory.shift();
            
            // Show battle animation
            const battleArea = document.getElementById('battleArea');
            battleArea.style.display = 'block';
            
            document.getElementById('playerChoiceDisplay').textContent = emojis[playerChoice];
            document.getElementById('aiChoiceDisplay').textContent = emojis[aiChoice];
            
            const resultDisplay = document.getElementById('resultDisplay');
            resultDisplay.className = `result ${result}`;
            
            if (result === 'win') {
                resultDisplay.textContent = '🎉 You Win!';
                playSound('win');
            } else if (result === 'lose') {
                resultDisplay.textContent = '😔 You Lose!';
                playSound('lose');
            } else {
                resultDisplay.textContent = '🤝 Draw!';
                playSound('draw');
            }
            
            // Update stats
            updateGameStats(result, playerChoice, aiChoice);
            
            // Remove selection after animation
            setTimeout(() => {
                document.querySelectorAll('.choice-btn').forEach(btn => {
                    btn.classList.remove('selected');
                });
            }, 1000);
        }

        function updateGameStats(result, playerChoice, aiChoice) {
            const users = JSON.parse(appStorage.getItem('users'));
            const userStats = users[currentUser].stats;
            
            // Update basic stats
            if (result === 'win') {
                userStats.wins++;
                userStats.streak++;
                if (userStats.streak > userStats.maxStreak) {
                    userStats.maxStreak = userStats.streak;
                }
            } else if (result === 'lose') {
                userStats.losses++;
                userStats.streak = 0;
            } else {
                userStats.draws++;
            }
            
            // Add to history
            userStats.history.push({
                playerChoice,
                aiChoice,
                result,
                timestamp: new Date().toISOString()
            });
            
            // Keep only last 50 games in history
            if (userStats.history.length > 50) {
                userStats.history = userStats.history.slice(-50);
            }
            
            appStorage.setItem('users', JSON.stringify(users));
            updateStats();
            updateHistory();
        }

        function updateStats() {
            const users = JSON.parse(appStorage.getItem('users'));
            const stats = users[currentUser].stats;
            
            document.getElementById('wins').textContent = stats.wins;
            document.getElementById('losses').textContent = stats.losses;
            document.getElementById('draws').textContent = stats.draws;
            document.getElementById('streak').textContent = stats.streak;
            
            const totalGames = stats.wins + stats.losses + stats.draws;
            const winRate = totalGames > 0 ? Math.round((stats.wins / totalGames) * 100) : 0;
            document.getElementById('winRate').textContent = `${winRate}%`;
        }

        function updateHistory() {
            const users = JSON.parse(appStorage.getItem('users'));
            const history = users[currentUser].stats.history;
            const historyList = document.getElementById('historyList');
            
            historyList.innerHTML = '';
            
            // Show last 10 games
            const recentGames = history.slice(-10).reverse();
            recentGames.forEach(game => {
                const item = document.createElement('div');
                item.className = 'history-item';
                
                const resultEmoji = game.result === 'win' ? '✅' : game.result === 'lose' ? '❌' : '➖';
                const time = new Date(game.timestamp).toLocaleTimeString();
                
                item.innerHTML = `
                    <div>
                        <span>${emojis[game.playerChoice]} vs ${emojis[game.aiChoice]}</span>
                        <span style="margin-left: 10px; font-size: 12px; opacity: 0.7">${time}</span>
                    </div>
                    <div>${resultEmoji}</div>
                `;
                
                historyList.appendChild(item);
            });
            
            if (recentGames.length === 0) {
                historyList.innerHTML = '<div style="text-align: center; opacity: 0.6">No games played yet</div>';
            }
        }

        function resetStats() {
            if (!confirm('Are you sure you want to reset all your stats and history?')) return;
            
            const users = JSON.parse(appStorage.getItem('users'));
            users[currentUser].stats = {
                wins: 0,
                losses: 0,
                draws: 0,
                history: [],
                streak: 0,
                maxStreak: 0
            };
            
            appStorage.setItem('users', JSON.stringify(users));
            aiMemory = [];
            updateStats();
            updateHistory();
            
            document.getElementById('battleArea').style.display = 'none';
        }

        function showLeaderboard() {
            const users = JSON.parse(appStorage.getItem('users'));
            const leaderboardData = [];
            
            for (const username in users) {
                const stats = users[username].stats;
                const totalGames = stats.wins + stats.losses + stats.draws;
                const winRate = totalGames > 0 ? (stats.wins / totalGames) * 100 : 0;
                
                leaderboardData.push({
                    username,
                    winRate: winRate.toFixed(1),
                    totalGames,
                    maxStreak: stats.maxStreak || 0
                });
            }
            
            // Sort by win rate
            leaderboardData.sort((a, b) => b.winRate - a.winRate);
            
            const leaderboardList = document.getElementById('leaderboardList');
            leaderboardList.innerHTML = '';
            
            leaderboardData.forEach((player, index) => {
                const item = document.createElement('div');
                item.className = 'leaderboard-item';
                
                const medal = index === 0 ? '🥇' : index === 1 ? '🥈' : index === 2 ? '🥉' : `#${index + 1}`;
                
                item.innerHTML = `
                    <div>
                        <span style="font-size: 24px; margin-right: 10px">${medal}</span>
                        <span style="font-weight: bold">${player.username}</span>
                        ${player.username === currentUser ? ' (You)' : ''}
                    </div>
                    <div style="text-align: right">
                        <div style="font-weight: bold">${player.winRate}% Win Rate</div>
                        <div style="font-size: 12px; opacity: 0.7">${player.totalGames} games | ${player.maxStreak} max streak</div>
                    </div>
                `;
                
                leaderboardList.appendChild(item);
            });
            
            document.getElementById('leaderboardSection').style.display = 'block';
        }

        function hideLeaderboard() {
            document.getElementById('leaderboardSection').style.display = 'none';
        }

        // Check if user is already logged in
        window.onload = function() {
            const savedUser = appStorage.getItem('currentUser');
            if (savedUser) {
                const users = JSON.parse(appStorage.getItem('users') || '{}');
                if (users[savedUser]) {
                    currentUser = savedUser;
                    aiMemory = users[savedUser].stats.history.slice(-10).map(h => h.playerChoice);
                    showGame();
                }
            }
        };