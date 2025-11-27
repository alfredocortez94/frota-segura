const isAuthenticated = (req, res, next) => {
    if (req.session && req.session.user) {
        return next();
    }
    res.redirect('/login');
};

const isAdmin = (req, res, next) => {
    if (req.session && req.session.user && req.session.user.perfil === 'admin') {
        return next();
    }
    res.status(403).send('Acesso negado. Apenas administradores.');
};

const isManager = (req, res, next) => {
    if (req.session && req.session.user && (req.session.user.perfil === 'admin' || req.session.user.perfil === 'operador')) {
        return next();
    }
    res.status(403).render('error', { message: 'Acesso negado. Você não tem permissão para acessar esta página.', layout: false });
};

module.exports = { isAuthenticated, isAdmin, isManager };
