'use strict';

const Boom = require('@hapi/boom');
const { Service } = require('@hapipal/schmervice');

module.exports = class FavoriteService extends Service {

    async add(userId, movieId) {

        const { Favorite, Movie } = this.server.models();

        const movie = await Movie.query().findById(movieId);
        if (!movie) {
            throw Boom.notFound('Movie not found');
        }

        const existing = await Favorite.query().findOne({ userId, movieId });
        if (existing) {
            throw Boom.conflict('This movie is already in your favorites');
        }

        return Favorite.query().insertAndFetch({ userId, movieId });
    }

    async remove(userId, movieId) {

        const { Favorite } = this.server.models();

        const existing = await Favorite.query().findOne({ userId, movieId });
        if (!existing) {
            throw Boom.notFound('This movie is not in your favorites');
        }

        return Favorite.query().deleteById(existing.id);
    }

    async getByUser(userId) {

        const { Favorite, Movie } = this.server.models();

        const favorites = await Favorite.query().where({ userId });
        const movieIds = favorites.map((f) => f.movieId);

        if (movieIds.length === 0) {
            return [];
        }

        return Movie.query().findByIds(movieIds);
    }

    async getUsersByMovie(movieId) {

        const { Favorite, User } = this.server.models();

        const favorites = await Favorite.query().where({ movieId });
        const userIds = favorites.map((f) => f.userId);

        if (userIds.length === 0) {
            return [];
        }

        return User.query().findByIds(userIds);
    }
};
