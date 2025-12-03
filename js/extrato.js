class ExtratoService {
    constructor() {
        this.API_BASE = API_CONFIG.BASE_URL;
    }
    
    // RF-06: Consultar Extrato
    async buscarExtratoConta(idConta) {
        try {
            const response = await fetch(`${this.API_BASE}/lancamentos/conta/${idConta}`);
            
            if (!response.ok) {
                throw new APIError('Erro ao buscar extrato', response.status);
            }
            
            return await response.json();
            
        } catch (error) {
            console.error('Erro ao buscar extrato:', error);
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
    
    async buscarDetalhesConta(idConta) {
        try {
            const response = await fetch(`${this.API_BASE}/contas/${idConta}`);
            
            if (!response.ok) {
                throw new APIError('Erro ao buscar detalhes da conta', response.status);
            }
            
            return await response.json();
            
        } catch (error) {
            console.error('Erro ao buscar detalhes da conta:', error);
            throw error;
        }
    }
}

// Inicializar serviço de extrato
const extratoService = new ExtratoService();
window.extratoService = extratoService;

// Gerenciamento da página de extrato
document.addEventListener('DOMContentLoaded', async function() {
    // Verificar autenticação
    if (!sessionManager.isAuthenticated()) {
        window.location.href = 'login.html';
        return;
    }
    
    const user = sessionManager.getUser();
    if (!user) return;
    
    // Carregar contas do cliente
    await carregarContasParaExtrato(user.id);
    
    // Verificar se há parâmetro de conta na URL
    const urlParams = new URLSearchParams(window.location.search);
    const contaId = urlParams.get('conta');
    
    if (contaId) {
        document.getElementById('contaSelect').value = contaId;
        await consultarExtrato(contaId);
    }
    
    // Configurar botão de consulta
    const consultarBtn = document.getElementById('consultarBtn');
    if (consultarBtn) {
        consultarBtn.addEventListener('click', async function() {
            const contaId = document.getElementById('contaSelect').value;
            if (!contaId || contaId === '') {
                showAlert('error', 'Selecione uma conta para consultar o extrato.');
                return;
            }
            
            await consultarExtrato(contaId);
        });
    }
    
    // Configurar botão de voltar
    const voltarBtn = document.getElementById('voltarBtn');
    if (voltarBtn) {
        voltarBtn.addEventListener('click', function() {
            window.location.href = 'menu.html';
        });
    }
});

async function carregarContasParaExtrato(idCliente) {
    try {
        const contaSelect = document.getElementById('contaSelect');
        if (!contaSelect) return;
        
        // Limpar opções
        contaSelect.innerHTML = '<option value="">Selecione uma conta</option>';
        
        const contas = await extratoService.buscarContasCliente(idCliente);
        
        if (contas.length === 0) {
            showAlert('warning', 'Você não tem contas cadastradas.');
            return;
        }
        
        // Adicionar opções
        contas.forEach(conta => {
            const option = document.createElement('option');
            option.value = conta.id;
            option.textContent = `${conta.numero} - Saldo: ${Formatter.formatCurrency(conta.saldo)}`;
            contaSelect.appendChild(option);
        });
        
    } catch (error) {
        console.error('Erro ao carregar contas:', error);
        showAlert('error', 'Erro ao carregar contas. Tente novamente.');
    }
}

async function consultarExtrato(idConta) {
    try {
        const extratoList = document.getElementById('extratoList');
        const saldoAtualElement = document.getElementById('saldoAtual');
        const consultarBtn = document.getElementById('consultarBtn');
        
        if (!extratoList || !saldoAtualElement || !consultarBtn) return;
        
        // Mostrar loading
        const originalText = consultarBtn.innerHTML;
        consultarBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Consultando...';
        consultarBtn.disabled = true;
        
        extratoList.innerHTML = `
            <tr>
                <td colspan="4" style="text-align: center; padding: 40px;">
                    <i class="fas fa-spinner fa-spin"></i> Carregando extrato...
                </td>
            </tr>
        `;
        
        // Buscar extrato e detalhes da conta
        const [extrato, detalhesConta] = await Promise.all([
            extratoService.buscarExtratoConta(idConta),
            extratoService.buscarDetalhesConta(idConta)
        ]);
        
        // Atualizar saldo atual
        saldoAtualElement.textContent = Formatter.formatCurrency(detalhesConta.saldo);
        
        // Atualizar lista de extrato
        if (extrato.length === 0) {
            extratoList.innerHTML = `
                <tr>
                    <td colspan="4" style="text-align: center; padding: 40px;">
                        <i class="fas fa-file-invoice-dollar"></i>
                        <p>Nenhuma movimentação encontrada para esta conta.</p>
                    </td>
                </tr>
            `;
            
            // Restaurar botão
            consultarBtn.innerHTML = originalText;
            consultarBtn.disabled = false;
            return;
        }
        
        extratoList.innerHTML = '';
        extrato.forEach(lancamento => {
            const row = document.createElement('tr');
            
            // Determinar classe CSS baseada no tipo
            const tipoClass = lancamento.tipo === 'DEPÓSITO' ? 'credito' : 'debito';
            const tipoIcon = lancamento.tipo === 'DEPÓSITO' ? 'fa-arrow-down' : 'fa-arrow-up';
            
            row.innerHTML = `
                <td>${Formatter.formatDate(lancamento.data || new Date().toISOString())}</td>
                <td class="${tipoClass}">
                    <i class="fas ${tipoIcon}"></i>
                    ${Formatter.formatCurrency(lancamento.valor)}
                </td>
                <td>
                    <span class="badge badge-${lancamento.tipo === 'DEPÓSITO' ? 'success' : 'warning'}">
                        ${lancamento.tipo}
                    </span>
                </td>
                <td>${lancamento.descricao || 'Movimentação'}</td>
            `;
            extratoList.appendChild(row);
        });
        
        // Adicionar CSS para crédito/débito
        const style = document.createElement('style');
        style.textContent = `
            .credito { color: #2e7d32; font-weight: bold; }
            .debito { color: #c62828; font-weight: bold; }
            .badge { padding: 5px 10px; border-radius: 20px; font-size: 0.8rem; }
            .badge-success { background: #e8f5e9; color: #2e7d32; }
            .badge-warning { background: #fff3e0; color: #ef6c00; }
        `;
        document.head.appendChild(style);
        
        // Restaurar botão
        consultarBtn.innerHTML = originalText;
        consultarBtn.disabled = false;
        
    } catch (error) {
        console.error('Erro ao consultar extrato:', error);
        showAlert('error', 'Erro ao consultar extrato. Tente novamente.');
        
        // Restaurar botão
        const consultarBtn = document.getElementById('consultarBtn');
        consultarBtn.innerHTML = '<i class="fas fa-search"></i> Consultar';
        consultarBtn.disabled = false;
    }
}