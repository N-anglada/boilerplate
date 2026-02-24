'use strict';

const Joi = require('joi');

module.exports = {
    method: 'delete',
    path: '/user/{id}/favorite/{movieId}',
    options: {
        auth: {
            scope: ['user', 'admin']
        },
        tags: ['api'],
        validate: {
            params: Joi.object({
                id: Joi.number().integer().required().description('Id of the user'),
                movieId: Joi.number().integer().required().description('Id of the movie to remove from favorites')
            })
        }
    },
    handler: async (request, h) => {

        const { favoriteService } = request.services();

        await favoriteService.remove(request.params.id, request.params.movieId);

        return '';
    }
};
