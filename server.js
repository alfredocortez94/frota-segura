const express = require('express');
const path = require('path');
const methodOverride = require('method-override');
const multer = require('multer');
const session = require('express-session');
const db = require('./database/db');
const { isAuthenticated, isManager } = require('./middleware/auth');

// ... (rest of the file)



const app = express();
const PORT = process.env.PORT || 3000;

// Configuração do EJS
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Middleware
app.use(express.static(path.join(__dirname, 'public')));
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(methodOverride('_method'));

// Configuração de Sessão
app.use(session({
    secret: 'frota-dpt-secret-key', // Em produção, usar variável de ambiente
    resave: false,
    saveUninitialized: false,
    cookie: { maxAge: 24 * 60 * 60 * 1000 } // 24 horas
}));

// Middleware para disponibilizar usuário na view
app.use((req, res, next) => {
    res.locals.user = req.session.user || null;
    next();
});

// Configuração do Multer
const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        const uploadPath = path.join(__dirname, 'public/uploads');
        // Verifica se a pasta existe, se não, cria (embora tenhamos criado no setup)
        const fs = require('fs');
        if (!fs.existsSync(uploadPath)) {
            fs.mkdirSync(uploadPath, { recursive: true });
        }
        cb(null, uploadPath);
    },
    filename: function (req, file, cb) {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        cb(null, uniqueSuffix + path.extname(file.originalname));
    }
});

const upload = multer({
    storage: storage,
    limits: { fileSize: 5 * 1024 * 1024 } // Limite de 5MB
});

// Disponibilizar upload para as rotas
app.locals.upload = upload;

// Rotas
const authRoutes = require('./routes/auth');
const indexRoutes = require('./routes/index');
const veiculosRoutes = require('./routes/veiculos');
const motoristasRoutes = require('./routes/motoristas');
const movimentacoesRoutes = require('./routes/movimentacoes');
const abastecimentosRoutes = require('./routes/abastecimentos');
const relatoriosRoutes = require('./routes/relatorios');

app.use('/', authRoutes); // Rotas de auth (login, logout) não protegidas (exceto gestão de usuários)
app.use('/', isAuthenticated, indexRoutes); // Dashboard protegido
app.use('/veiculos', isAuthenticated, isManager, veiculosRoutes);
app.use('/motoristas', isAuthenticated, isManager, motoristasRoutes);
app.use('/movimentacoes', isAuthenticated, movimentacoesRoutes);
app.use('/abastecimentos', isAuthenticated, abastecimentosRoutes);
app.use('/relatorios', isAuthenticated, isManager, relatoriosRoutes);
app.use('/multas', isAuthenticated, isManager, require('./routes/multas'));

// Tratamento de erros 404
app.use((req, res, next) => {
    res.status(404).send('Página não encontrada');
});

// Iniciar servidor
app.listen(PORT, '0.0.0.0', () => {
    console.log(`Servidor rodando em http://localhost:${PORT}`);
    console.log(`Acesse via IP na rede local: http://<SEU_IP>:${PORT}`);
});
