# Barber SaaS

Uma plataforma **SaaS Premium** para agendamento de barbearias, focada em entregar uma experiência elegante para clientes e um controle total para donos de barbearia (Admins).

---

## 🚀 Funcionalidades Principal

### Para Barbearias (Admins)
- **Gestão de Serviços**: Adicione, remova e edite serviços e preços.
- **Painel Administrativo Multinível**:
  - **Basic**: Agendamentos básicos e limite de serviços.
  - **Premium**: Histórico completo e gestão ilimitada.
  - **Plus**: Dashboard avançado com métricas de faturamento e retenção de clientes.
- **Configuração de Horários**: Definição de horários de abertura, fechamento e intervalos.
- **Multi-Tenant**: Cada barbearia possui seu próprio contexto de dados, acessível via slug ou ID.

### Para Clientes
- **Agendamento Inteligente**: Escolha de data e horário conforme disponibilidade real.
- **Authentication**: Login e Cadastro integrados por barbearia.
- **Interface Premium**: Design responsivo e moderno focado na experiência do usuário.

---

## 🛠️ Tecnologias

### Front-end
- **HTML5 & Vanilla JS**: Focado em performance e sem dependências pesadas.
- **CSS Avançado**: Design limpo com efeitos de glassmorphism e animações modernas.
- **Tailwind CSS**: Estilização rápida e consistente (utilizado via CDN ou build).

### Back-end
- **Python Flask**: API robusta e modular.
- **SQLAlchemy & Flask-Migrate**: Gestão de banco de dados relacional.
- **PostgreSQL (Supabase)**: Armazenamento escalável e seguro.
- **JWT Extended**: Autenticação segura por tokens.

---

## 📁 Estrutura do Projeto

```text
├── barber/                 # Backend Flask
│   ├── migrations/         # Histórico de alterações do banco
│   ├── routes/             # Definição dos endpoints
│   ├── models.py           # Modelos de dados (SQLAlchemy)
│   └── app.py              # Ponto de entrada da API
│
└── front-end-barber/       # Frontend Estático
    ├── assets/             # Estilos (CSS) e Lógica Core (JS)
    ├── pages/              # Telas (Auth, Admin, Cliente, Master)
    └── index.html          # Landing Page dinâmica
```

---

## ⚙️ Como Rodar

### 1. Configurar o Backend
1. Navegue até a pasta `barber`.
2. Instale as dependências:
   ```bash
   pip install flask flask-sqlalchemy flask-migrate flask-cors flask-jwt-extended psycopg python-dotenv
   ```
3. Configure o arquivo `.env` com sua `DATABASE_URL`.
4. Rode as migrações:
   ```bash
   $env:FLASK_APP = "app.py"
   python -m flask db upgrade
   ```
5. Inicie a API:
   ```bash
   python app.py
   ```

### 2. Configurar o Frontend
1. Navegue até a pasta `front-end-barber`.
2. Utilize qualquer servidor estático (como o **Live Server** do VS Code) para abrir a `index.html`.
3. Certifique-se de acessar via link com parâmetro de barbearia para o primeiro uso: `index.html?barbearia=principal`.

---

## 🎨 Design System
O projeto utiliza uma paleta de cores voltada para o mercado de luxo:
- **Cor Primária**: `#D4AF37` (Dourado Brand)
- **Fundo**: `#020617` (Darker Navy)
- **Painéis**: Vidro fumê com transparência e desfoque (`backdrop-filter`).

---

## Autor
- **Gabriel Camargo Gonçalves Silva**  
  [GitHub](https://github.com/gabrielcamargogsilva)  
  • gabriel.cgsilva.senai@gmail.com  
  • gabrielcamargogsilva@gmail.com

## Licença
Este projeto está licenciado sob a Licença MIT 
