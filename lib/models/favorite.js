'use strict';

const Joi = require('joi');
const { Model } = require('@hapipal/schwifty');

module.exports = class Favorite extends Model {

    static get tableName() {

        return 'favorite';
    }

    static get joiSchema() {

        return Joi.object({
            id: Joi.number().integer().greater(0),
            userId: Joi.number().integer().greater(0).description('Id of the user'),
            movieId: Joi.number().integer().greater(0).description('Id of the movie'),
            createdAt: Joi.date()
        });
    }

    $beforeInsert(queryContext) {

        this.createdAt = new Date();
    }
};
