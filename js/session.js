class SessionManager {
    constructor() {
        this.SESSION_KEY = 'obank_session';
        this.lastActivity = Date.now();
        this.init();
    }
    
    init() {
        // Verificar sessão ao carregar
        this.checkSession();
        
        // Monitorar atividade do usuário
        document.addEventListener('click', () => this.updateActivity());
        document.addEventListener('keypress', () => this.updateActivity());
        
        // Verificar inatividade a cada 30 segundos
        setInterval(() => this.checkInactivity(), 30000);
    }
    
    // RF-07: Controlar acesso e segurança
    checkSession() {
        const session = this.getSession();
        
        // Redirecionar páginas protegidas se não autenticado
        const protectedPages = ['menu.html', 'contas.html', 'operacao.html', 'extrato.html'];
        const currentPage = window.location.pathname.split('/').pop();
        
        if (protectedPages.includes(currentPage) && !session) {
            window.location.href = 'login.html';
            return;
        }
        
        // Redirecionar páginas de login/cadastro se já autenticado
        const authPages = ['login.html', 'cadastro.html', 'index.html'];
        if (authPages.includes(currentPage) && session) {
            window.location.href = 'menu.html';
        }
    }
    
    // RF-07: Encerrar sessão após 1 minuto de inatividade
    checkInactivity() {
        const now = Date.now();
        const timeDiff = now - this.lastActivity;
        
        if (timeDiff > API_CONFIG.SESSION_TIMEOUT) {
            this.logout();
            this.showSessionExpiredMessage();
        }
    }
    
    updateActivity() {
        this.lastActivity = Date.now();
    }
    
    setSession(userData) {
        const sessionData = {
            user: userData,
            timestamp: Date.now()
        };
        localStorage.setItem(this.SESSION_KEY, JSON.stringify(sessionData));
        this.lastActivity = Date.now();
    }
    
    getSession() {
        const sessionData = localStorage.getItem(this.SESSION_KEY);
        if (!sessionData) return null;
        
        const session = JSON.parse(sessionData);
        
        // Verificar se a sessão expirou
        const now = Date.now();
        const sessionAge = now - session.timestamp;
        
        if (sessionAge > API_CONFIG.SESSION_TIMEOUT) {
            this.clearSession();
            return null;
        }
        
        return session.user;
    }
    
    clearSession() {
        localStorage.removeItem(this.SESSION_KEY);
        this.lastActivity = Date.now();
    }
    
    logout() {
        this.clearSession();
        window.location.href = 'login.html?message=Sessão expirada. Faça login novamente.';
    }
    
    showSessionExpiredMessage() {
        const alert = document.createElement('div');
        alert.className = 'alert alert-warning';
        alert.innerHTML = `
            <i class="fas fa-exclamation-triangle"></i>
            <div>
                <strong>Sessão expirada!</strong>
                <p>Sua sessão foi encerrada devido à inatividade. Faça login novamente.</p>
            </div>
        `;
        document.body.prepend(alert);
        
        setTimeout(() => alert.remove(), 5000);
    }
    
    // Verificar se usuário está autenticado
    isAuthenticated() {
        return this.getSession() !== null;
    }
    
    // Obter dados do usuário logado
    getUser() {
        return this.getSession();
    }
}

// Inicializar gerenciador de sessão
const sessionManager = new SessionManager();
window.sessionManager = sessionManager;