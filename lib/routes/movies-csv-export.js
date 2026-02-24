'use strict';

module.exports = {
    method: 'post',
    path: '/movies/csv-export',
    options: {
        auth: {
            scope: ['admin']
        },
        tags: ['api']
    },
    handler: async (request, h) => {

        const { brokerService } = request.services();

        const email = request.auth.credentials.email;

        await brokerService.publishCsvExport(email);

        return { message: 'Export CSV en cours, vous recevrez un mail avec le fichier.' };
    }
};
