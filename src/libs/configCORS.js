const configCORS = (app) => {
    app.use(function (req, res, next) {
        res.setHeader('Access-Control-Allow-Origin', process.env.REACT_APP_API_URL);
        res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS, PUT, PATCH, DELETE');
        res.setHeader('Access-Control-Allow-Headers', 'X-Requested-With,content-type,Authorization');
        res.setHeader('Access-Control-Allow-Credentials', true);
        next();
    });
    // Xử lý yêu cầu preflight
    app.options('*', (req, res) => {
        res.set({
            'Access-Control-Allow-Origin': process.env.REACT_APP_API_URL,
            'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
            'Access-Control-Allow-Headers': 'X-Requested-With, content-type, Authorization',
        });
        res.status(200).end(); // Phản hồi với mã trạng thái 200
    });
}
export default configCORS;