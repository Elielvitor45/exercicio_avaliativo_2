// Configurações globais da API
const API_CONFIG = {
    BASE_URL: 'http://localhost:8888/api',
    TIMEOUT: 30000,
    SESSION_TIMEOUT: 300000
};

// Utilitários de formatação
const Formatter = {
    formatCurrency: (value) => {
        return new Intl.NumberFormat('pt-BR', {
            style: 'currency',
            currency: 'BRL'
        }).format(value);
    },
    
    formatDate: (dateString) => {
        const date = new Date(dateString);
        return new Intl.DateTimeFormat('pt-BR').format(date);
    },
    
    formatCPF: (cpf) => {
        return cpf.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4');
    }
};

// Utilitários de validação
const Validator = {
    validateCPF: (cpf) => {
        const cleanCPF = cpf.replace(/\D/g, '');
        return cleanCPF.length === 11;
    },
    
    validatePassword: (password) => {
        return password.length >= 3;
    },
    
    validateAmount: (amount) => {
        return !isNaN(amount) && amount > 0;
    }
};

// fallback de showAlert — coloca em utils.js ou no topo de contas.js
window.showAlert = window.showAlert || function(type, message, timeout = 4000) {
    try {
        // container principal
        let container = document.getElementById('global-alert-container');
        if (!container) {
            container = document.createElement('div');
            container.id = 'global-alert-container';
            container.style.position = 'fixed';
            container.style.top = '20px';
            container.style.right = '20px';
            container.style.zIndex = '9999';
            container.style.display = 'flex';
            container.style.flexDirection = 'column';
            container.style.gap = '8px';
            document.body.appendChild(container);
        }

        const colors = {
            success: '#155724',
            error: '#721c24',
            info: '#0c5460',
            warning: '#856404'
        };
        const bg = {
            success: '#d4edda',
            error: '#f8d7da',
            info: '#d1ecf1',
            warning: '#fff3cd'
        };

        const el = document.createElement('div');
        el.textContent = message;
        el.style.padding = '10px 14px';
        el.style.borderRadius = '6px';
        el.style.boxShadow = '0 2px 6px rgba(0,0,0,0.08)';
        el.style.maxWidth = '320px';
        el.style.fontFamily = 'Arial, sans-serif';
        el.style.fontSize = '14px';
        el.style.color = colors[type] || '#0b1b2b';
        el.style.background = bg[type] || '#e2e3e5';
        el.style.border = `1px solid rgba(0,0,0,0.05)`;
        el.style.opacity = '0';
        el.style.transform = 'translateY(-6px)';
        el.style.transition = 'opacity .18s ease, transform .18s ease';

        container.appendChild(el);
        // trigger animation
        requestAnimationFrame(() => {
            el.style.opacity = '1';
            el.style.transform = 'translateY(0)';
        });

        // remover depois do timeout
        setTimeout(() => {
            el.style.opacity = '0';
            el.style.transform = 'translateY(-6px)';
            setTimeout(() => container.removeChild(el), 200);
        }, timeout);
    } catch (e) {
        // último recurso: log no console para não quebrar nada
        console.error('showAlert fallback error:', e);
    }
};


class APIError extends Error {
    constructor(message, status) {
        super(message);
        this.name = 'APIError';
        this.status = status;
    }
}

// Exportar para uso global
window.API_CONFIG = API_CONFIG;
window.Formatter = Formatter;
window.Validator = Validator;
window.APIError = APIError;