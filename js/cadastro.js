class CadastroService {
    constructor() {
        this.API_BASE = API_CONFIG.BASE_URL;
    }
    
    // RF-01: Cadastrar Cliente
    async cadastrarCliente(cliente) {
        try {
            // Validar dados
            if (!cliente.nome || cliente.nome.trim().length < 3) {
                throw new Error('Nome deve ter pelo menos 3 caracteres.');
            }
            
            if (!Validator.validateCPF(cliente.cpf)) {
                throw new Error('CPF inválido. Digite 11 números.');
            }
            
            if (!Validator.validatePassword(cliente.senha)) {
                throw new Error('Senha deve ter pelo menos 3 caracteres.');
            }
            
            // Verificar se CPF já existe
            const cpfExists = await this.verificarCPF(cliente.cpf);
            console.log(cliente.cpf);
            if (cpfExists) {
                throw new Error('CPF já cadastrado no sistema.');
            }
            
            // Cadastrar cliente
            const response = await fetch(`${this.API_BASE}/clientes`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    nome: cliente.nome.trim(),
                    cpf: cliente.cpf.replace(/\D/g, ''),
                    senha: cliente.senha
                })
            });
            
            if (!response.ok) {
                const error = await response.json();
                throw new APIError(error.message || 'Erro ao cadastrar cliente', response.status);
            }
            
            const novoCliente = await response.json();
            
            // Autenticar automaticamente após cadastro
            await authService.login(cliente.cpf, cliente.senha);
            
            return novoCliente;
            
        } catch (error) {
            console.error('Erro no cadastro:', error);
            throw error;
        }
    }
    
    async verificarCPF(cpf) {
        try {
            const cleanCPF = cpf.replace(/\D/g, '');
            const response = await fetch(`${this.API_BASE}/clientes/exists?cpf=${cleanCPF}`);
            
            if (!response.ok) {
                throw new APIError('Erro ao verificar CPF', response.status);
            }
            
            const result = await response.json();
            return result.exists || false;
            
        } catch (error) {
            console.error('Erro ao verificar CPF:', error);
            throw error;
        }
    }
}

// Inicializar serviço de cadastro
const cadastroService = new CadastroService();
window.cadastroService = cadastroService;

// Configurar formulário de cadastro
document.addEventListener('DOMContentLoaded', function() {
    const cadastroForm = document.getElementById('cadastroForm');
    
    if (cadastroForm) {
        // Formatar CPF automaticamente
        const cpfInput = document.getElementById('cpf');
        if (cpfInput) {
            cpfInput.addEventListener('input', function(e) {
                let value = e.target.value.replace(/\D/g, '');
                
                if (value.length > 11) value = value.substring(0, 11);
                
                if (value.length > 9) {
                    value = value.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4');
                } else if (value.length > 6) {
                    value = value.replace(/(\d{3})(\d{3})(\d{1,3})/, '$1.$2.$3');
                } else if (value.length > 3) {
                    value = value.replace(/(\d{3})(\d{1,3})/, '$1.$2');
                }
                
                e.target.value = value;
            });
        }
        
        cadastroForm.addEventListener('submit', async function(e) {
            e.preventDefault();
            
            const nome = document.getElementById('nome').value;
            const cpf = document.getElementById('cpf').value;
            const senha = document.getElementById('senha').value;
            const confirmarSenha = document.getElementById('confirmarSenha').value;
            
            // Validar senhas
            if (senha !== confirmarSenha) {
                showAlert('error', 'As senhas não coincidem.');
                return;
            }
            
            // Mostrar loading
            const submitBtn = this.querySelector('button[type="submit"]');
            const originalText = submitBtn.innerHTML;
            submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Cadastrando...';
            submitBtn.disabled = true;
            
            try {
                await cadastroService.cadastrarCliente({ nome, cpf, senha });
                
                // Redirecionar para o menu
                window.location.href = 'menu.html';
                
            } catch (error) {
                // Mostrar erro
                showAlert('error', error.message || 'Erro ao cadastrar. Tente novamente.');
                
                // Restaurar botão
                submitBtn.innerHTML = originalText;
                submitBtn.disabled = false;
            }
        });
    }
});