class AuthService {
    constructor() {
        this.API_BASE = API_CONFIG.BASE_URL;
    }
    
    // RF-02: Autenticar Cliente
    async login(cpf, senha) {
        try {
            if (!Validator.validateCPF(cpf)) {
                throw new Error('CPF inválido. Digite 11 números.');
            }
            
            if (!Validator.validatePassword(senha)) {
                throw new Error('Senha deve ter pelo menos 3 caracteres.');
            }
            
            const response = await fetch(`${this.API_BASE}/clientes/login`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({ 
                    cpf: cpf.replace(/\D/g, ''),
                    senha 
                })
            });
            
            if (!response.ok) {
                const error = await response.json();
                throw new APIError(error.message || 'Erro na autenticação', response.status);
            }
            
            const userData = await response.json();
            
            // Salvar sessão
            sessionManager.setSession(userData);
            
            return userData;
            
        } catch (error) {
            console.error('Erro no login:', error);
            throw error;
        }
    }
    
    async logout() {
        sessionManager.logout();
    }
}

// Inicializar serviço de autenticação
const authService = new AuthService();
window.authService = authService;

// Configurar formulário de login
document.addEventListener('DOMContentLoaded', function() {
    const loginForm = document.getElementById('loginForm');
    
    if (loginForm) {
        loginForm.addEventListener('submit', async function(e) {
            e.preventDefault();
            
            const cpf = document.getElementById('cpf').value;
            const senha = document.getElementById('senha').value;
            
            // Mostrar loading
            const submitBtn = this.querySelector('button[type="submit"]');
            const originalText = submitBtn.innerHTML;
            submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Autenticando...';
            submitBtn.disabled = true;
            
            try {
                await authService.login(cpf, senha);
                
                // Redirecionar para o menu
                window.location.href = 'menu.html';
                
            } catch (error) {
                // Mostrar erro
                showAlert('error', error.message || 'Erro ao fazer login. Verifique suas credenciais.');
                
                // Restaurar botão
                submitBtn.innerHTML = originalText;
                submitBtn.disabled = false;
            }
        });
    }
});

// Função auxiliar para mostrar alertas
function showAlert(type, message) {
    const alertDiv = document.createElement('div');
    alertDiv.className = `alert alert-${type}`;
    alertDiv.innerHTML = `
        <i class="fas fa-${type === 'success' ? 'check-circle' : 'exclamation-circle'}"></i>
        <div>${message}</div>
    `;
    
    const container = document.querySelector('.form-container') || document.querySelector('.menu-container');
    if (container) {
        container.prepend(alertDiv);
        
        setTimeout(() => {
            alertDiv.remove();
        }, 5000);
    }
}