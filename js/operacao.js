class OperacaoService {
    constructor() {
        this.API_BASE = API_CONFIG.BASE_URL;
    }
    
    // RF-05: Realizar Operação Financeira
    async realizarOperacao(idConta, tipo, valor) {
        try {
            // Validar valor
            if (!Validator.validateAmount(valor)) {
                throw new Error('Valor inválido. Digite um valor positivo.');
            }
            
            // Para saques, verificar saldo primeiro
            if (tipo === 'SAQUE') {
                const saldoDisponivel = await this.verificarSaldoConta(idConta);
                if (saldoDisponivel < valor) {
                    throw new Error('Saldo insuficiente para realizar o saque.');
                }
            }
            
            // Registrar lançamento
            const response = await fetch(`${this.API_BASE}/lancamentos`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    valor: parseFloat(valor),
                    tipo: tipo,
                    idConta: parseInt(idConta)
                })
            });
            
            if (!response.ok) {
                const error = await response.json();
                throw new APIError(error.message || 'Erro ao realizar operação', response.status);
            }
            
            return await response.json();
            
        } catch (error) {
            console.error('Erro na operação:', error);
            throw error;
        }
    }
    
    async verificarSaldoConta(idConta) {
        try {
            const response = await fetch(`${this.API_BASE}/contas/${idConta}`);
            
            if (!response.ok) {
                throw new APIError('Erro ao verificar saldo', response.status);
            }
            
            const conta = await response.json();
            return conta.saldo;
            
        } catch (error) {
            console.error('Erro ao verificar saldo:', error);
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

// Inicializar serviço de operações
const operacaoService = new OperacaoService();
window.operacaoService = operacaoService;

// Gerenciamento da página de operações
document.addEventListener('DOMContentLoaded', async function() {
    // Verificar autenticação
    if (!sessionManager.isAuthenticated()) {
        window.location.href = 'login.html';
        return;
    }
    
    const user = sessionManager.getUser();
    if (!user) return;
    
    // Carregar contas do cliente
    await carregarContasParaOperacao(user.id);
    
    // Configurar formulário de operação
    const operacaoForm = document.getElementById('operacaoForm');
    if (operacaoForm) {
        operacaoForm.addEventListener('submit', async function(e) {
            e.preventDefault();
            
            const idConta = document.getElementById('contaSelect').value;
            const tipo = document.getElementById('operacaoSelect').value;
            const valor = document.getElementById('valorInput').value;
            
            if (!idConta || idConta === '') {
                showAlert('error', 'Selecione uma conta.');
                return;
            }
            
            if (!tipo || tipo === '') {
                showAlert('error', 'Selecione o tipo de operação.');
                return;
            }
            
            await realizarOperacao(idConta, tipo, valor);
        });
    }
    
    // Configurar botão de voltar
    const voltarBtn = document.getElementById('voltarBtn');
    if (voltarBtn) {
        voltarBtn.addEventListener('click', function() {
            window.location.href = 'menu.html';
        });
    }
    
    // Atualizar interface quando selecionar tipo de operação
    const operacaoSelect = document.getElementById('operacaoSelect');
    if (operacaoSelect) {
        operacaoSelect.addEventListener('change', function() {
            atualizarInterfaceOperacao(this.value);
        });
    }
});

async function carregarContasParaOperacao(idCliente) {
    try {
        const contaSelect = document.getElementById('contaSelect');
        if (!contaSelect) return;
        
        // Limpar opções
        contaSelect.innerHTML = '<option value="">Selecione uma conta</option>';
        
        const contas = await operacaoService.buscarContasCliente(idCliente);
        
        if (contas.length === 0) {
            showAlert('warning', 'Você não tem contas cadastradas. Crie uma conta primeiro.');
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

function atualizarInterfaceOperacao(tipo) {
    const valorLabel = document.getElementById('valorLabel');
    const valorInput = document.getElementById('valorInput');
    const confirmarBtn = document.getElementById('confirmarBtn');
    
    if (!valorLabel || !valorInput || !confirmarBtn) return;
    
    if (tipo === '') {
        valorLabel.textContent = 'Valor';
        confirmarBtn.innerHTML = '<i class="fas fa-check"></i> Confirmar';
        confirmarBtn.disabled = true;
        return;
    }
    
    const tipoText = tipo === 'SAQUE' ? 'SAQUE' : 'DEPOSITO';
    valorLabel.textContent = `Valor do ${tipoText}`;
    confirmarBtn.innerHTML = `<i class="fas fa-${tipo === 'SAQUE' ? 'money-bill-wave' : 'coins'}"></i> Confirmar ${tipoText}`;
    confirmarBtn.disabled = false;
}

async function realizarOperacao(idConta, tipo, valor) {
    try {
        const confirmarBtn = document.getElementById('confirmarBtn');
        const originalText = confirmarBtn.innerHTML;
        
        // Mostrar loading
        confirmarBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Processando...';
        confirmarBtn.disabled = true;
        
        const resultado = await operacaoService.realizarOperacao(idConta, tipo, valor);
        
        // Mostrar sucesso
        const tipoText = tipo === 'SAQUE' ? 'saque' : 'deposito';
        showAlert('success', `${tipoText.charAt(0).toUpperCase() + tipoText.slice(1)} de ${Formatter.formatCurrency(valor)} realizado com sucesso!`);
        
        // Limpar formulário
        document.getElementById('operacaoForm').reset();
        
        // Atualizar lista de contas
        const user = sessionManager.getUser();
        await carregarContasParaOperacao(user.id);
        
        // Restaurar botão
        confirmarBtn.innerHTML = originalText;
        confirmarBtn.disabled = false;
        
    } catch (error) {
        console.error('Erro na operação:', error);
        showAlert('error', error.message || 'Erro ao realizar operação. Tente novamente.');
        
        // Restaurar botão
        const confirmarBtn = document.getElementById('confirmarBtn');
        confirmarBtn.innerHTML = '<i class="fas fa-check"></i> Confirmar';
        confirmarBtn.disabled = false;
    }
}