class MenuService {
    constructor() {
        this.API_BASE = API_CONFIG.BASE_URL;
    }
    
    // RF-03: Exibir Menu de Acesso
    async carregarDadosUsuario() {
        try {
            const user = sessionManager.getUser();
            if (!user) {
                throw new Error('Usuário não autenticado');
            }
            
            // Buscar contas do cliente para calcular saldo total
            const contas = await this.buscarContasCliente(user.id);
            
            // Calcular saldo total
            const saldoTotal = contas.reduce((total, conta) => total + conta.saldo, 0);
            
            return {
                user,
                saldoTotal,
                contas
            };
            
        } catch (error) {
            console.error('Erro ao carregar dados do menu:', error);
            throw error;
        }
    }
    
    async buscarContasCliente(idCliente) {
        try {
            const response = await fetch(`${this.API_BASE}/contas/cliente/${idCliente}`);
            
            if (!response.ok) {
                throw new APIError('Erro ao buscar contas', response.status);
            }
            
            return await response.json();
            
        } catch (error) {
            console.error('Erro ao buscar contas:', error);
            throw error;
        }
    }
}

// Inicializar serviço do menu
const menuService = new MenuService();
window.menuService = menuService;

// Carregar menu principal
document.addEventListener('DOMContentLoaded', async function() {
    // Verificar autenticação
    if (!sessionManager.isAuthenticated()) {
        window.location.href = 'login.html';
        return;
    }
    
    // Atualizar informações do usuário
    await atualizarInformacoesUsuario();
    
    // Configurar logout
    const logoutBtn = document.getElementById('logoutBtn');
    if (logoutBtn) {
        logoutBtn.addEventListener('click', function(e) {
            e.preventDefault();
            authService.logout();
        });
    }
    
    // Configurar menu responsivo para mobile
    setupMenuResponsivo();
});

async function atualizarInformacoesUsuario() {
    try {
        const userInfo = document.getElementById('userInfo');
        const userName = document.getElementById('userName');
        const userBalance = document.getElementById('userBalance');
        
        if (!userInfo || !userName || !userBalance) return;
        
        // Mostrar loading
        userName.textContent = 'Carregando...';
        userBalance.textContent = 'R$ 0,00';
        
        const dados = await menuService.carregarDadosUsuario();
        
        // Atualizar nome do usuário (primeiro nome)
        const primeiroNome = dados.user.nome.split(' ')[0];
        userName.textContent = `Olá, ${primeiroNome}!`;
        
        // Atualizar saldo total
        userBalance.textContent = Formatter.formatCurrency(dados.saldoTotal);
        
        // Atualizar contador de contas
        const contasCount = document.getElementById('contasCount');
        if (contasCount) {
            contasCount.textContent = `${dados.contas.length} conta(s)`;
        }
        
    } catch (error) {
        console.error('Erro ao atualizar informações:', error);
        showAlert('error', 'Erro ao carregar informações. Tente novamente.');
    }
}

function setupMenuResponsivo() {
    const menuToggle = document.getElementById('menuToggle');
    const menuNav = document.getElementById('menuNav');
    
    if (menuToggle && menuNav) {
        menuToggle.addEventListener('click', function() {
            menuNav.classList.toggle('active');
        });
    }
}