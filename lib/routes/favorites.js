'use strict';

const Joi = require('joi');

module.exports = {
    method: 'get',
    path: '/user/{id}/favorites',
    options: {
        auth: {
            scope: ['user', 'admin']
        },
        tags: ['api'],
        validate: {
            params: Joi.object({
                id: Joi.number().integer().required().description('Id of the user')
            })
        }
    },
    handler: async (request, h) => {

        const { favoriteService } = request.services();

        return await favoriteService.getByUser(request.params.id);
    }
};
