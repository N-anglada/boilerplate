'use strict';

const Joi = require('joi');

module.exports = {
    method: 'post',
    path: '/user/{id}/favorite',
    options: {
        auth: {
            scope: ['user', 'admin']
        },
        tags: ['api'],
        validate: {
            params: Joi.object({
                id: Joi.number().integer().required().description('Id of the user')
            }),
            payload: Joi.object({
                movieId: Joi.number().integer().required().description('Id of the movie to add to favorites')
            })
        }
    },
    handler: async (request, h) => {

        const { favoriteService } = request.services();

        return await favoriteService.add(request.params.id, request.payload.movieId);
    }
};
