class ContaService {
    constructor() {
        this.API_BASE = API_CONFIG.BASE_URL;
    }
    
    async criarConta(idCliente, nomeCliente) {
        try {
            // Gerar número da conta no formato AA-999999
            let numeroConta;
            let tentativas = 0;
            const maxTentativas = 10;
            
            do {
                numeroConta = this.gerarNumeroConta(nomeCliente);
                const existe = await this.verificarNumeroConta(numeroConta);
                
                if (!existe) break;    // RF-04: Cadastrar Conta
                
                tentativas++;
                if (tentativas >= maxTentativas) {
                    throw new Error('Não foi possível gerar um número de conta único. Tente novamente.');
                }
                
            } while (true);
            
            // Criar conta
            const response = await fetch(`${this.API_BASE}/contas`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    numero: numeroConta,
                    saldo: 0,
                    idCliente: idCliente
                })
            });
            
            if (!response.ok) {
                const error = await response.json();
                throw new APIError(error.message || 'Erro ao criar conta', response.status);
            }
            await carregarContas(idCliente);

            return await response.json();
            
        } catch (error) {
            console.error('Erro ao criar conta:', error);
            throw error;
        }
    }
    
    // Gerar número da conta no formato AA-999999
    gerarNumeroConta(nomeCliente) {
        // Primeiras duas letras do nome em maiúsculas
        const prefixo = nomeCliente
            .substring(0, 2)
            .toUpperCase()
            .replace(/[^A-Z]/g, 'A'); // Se não for letra, usa 'A'
        
        // Número aleatório de 6 dígitos
        const numero = Math.floor(100000 + Math.random() * 900000);
        
        return `${prefixo}-${numero}`;
    }
    
    async verificarNumeroConta(numero) {
        try {
            const response = await fetch(`${this.API_BASE}/contas/exists?numero=${encodeURIComponent(numero)}`);
            
            if (!response.ok) {
                throw new APIError('Erro ao verificar número da conta', response.status);
            }
            
            const result = await response.json();
            return result.exists || false;
            
        } catch (error) {
            console.error('Erro ao verificar número da conta:', error);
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

// Inicializar serviço de contas
const contaService = new ContaService();
window.contaService = contaService;

// Gerenciamento da página de contas
document.addEventListener('DOMContentLoaded', async function() {
    // Verificar autenticação
    if (!sessionManager.isAuthenticated()) {
        window.location.href = 'login.html';
        return;
    }
    
    const user = sessionManager.getUser();
    if (!user) return;
    
    // Carregar contas do cliente
    await carregarContas(user.id);
    
    // Configurar criação de nova conta
    const criarContaBtn = document.getElementById('criarContaBtn');
    if (criarContaBtn) {
        criarContaBtn.addEventListener('click', async function() {
            await criarNovaConta(user.id, user.nome);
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

async function carregarContas(idCliente) {
    try {
        const contasList = document.getElementById('contasList');
        const saldoTotalElement = document.getElementById('saldoTotal');
        
        if (!contasList || !saldoTotalElement) return;
        
        // Mostrar loading
        contasList.innerHTML = `
            <tr>
                <td colspan="3" style="text-align: center; padding: 40px;">
                    <i class="fas fa-spinner fa-spin"></i> Carregando contas...
                </td>
            </tr>
        `;
        
        const contas = await contaService.buscarContasCliente(idCliente);
        
        // Calcular saldo total
        const saldoTotal = contas.reduce((total, conta) => total + conta.saldo, 0);
        saldoTotalElement.textContent = Formatter.formatCurrency(saldoTotal);
        
        // Atualizar lista de contas
        if (contas.length === 0) {
            contasList.innerHTML = `
                <tr>
                    <td colspan="3" style="text-align: center; padding: 40px;">
                        <i class="fas fa-university"></i>
                        <p>Nenhuma conta cadastrada. Crie sua primeira conta!</p>
                    </td>
                </tr>
            `;
            return;
        }
        
        contasList.innerHTML = '';
        contas.forEach(conta => {
            const row = document.createElement('tr');
            row.innerHTML = `
                <td>${conta.numero}</td>
                <td>${Formatter.formatCurrency(conta.saldo)}</td>
                <td>
                    <button class="btn btn-small btn-outline" onclick="verExtrato(${conta.id})">
                        <i class="fas fa-file-invoice-dollar"></i> Extrato
                    </button>
                </td>
            `;
            contasList.appendChild(row);
        });
        
    } catch (error) {
        console.error('Erro ao carregar contas:', error);
        showAlert('error', 'Erro ao carregar contas. Tente novamente.');
    }
}

async function criarNovaConta(idCliente, nomeCliente) {
    try {
        const criarContaBtn = document.getElementById('criarContaBtn');
        var originalText = criarContaBtn.innerHTML;
        
        // Mostrar loading
        criarContaBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Criando conta...';
        criarContaBtn.disabled = true;
        
        const novaConta = await contaService.criarConta(idCliente, nomeCliente);
        
        showAlert('success', `Conta ${novaConta.numero} criada com sucesso!`);
        
        await carregarContas(idCliente);

        criarContaBtn.innerHTML = originalText;
        criarContaBtn.disabled = false;
        
    } catch (error) {
        console.error('Erro ao criar conta:', error);
        showAlert('error', error.message || 'Erro ao criar conta. Tente novamente.');
        
        // Restaurar botão
        const criarContaBtn = document.getElementById('criarContaBtn');
        criarContaBtn.innerHTML = originalText;
        criarContaBtn.disabled = false;
    }
}

// Função para ver extrato (será usada também na página de extrato)
function verExtrato(idConta) {
    window.location.href = `extrato.html?conta=${idConta}`;
}
window.verExtrato = verExtrato;