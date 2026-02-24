'use strict';

const Boom = require('@hapi/boom');
const { Service } = require('@hapipal/schmervice');

module.exports = class MovieService extends Service {

    async create(movie) {

        const { Movie, User } = this.server.models();
        const { mailService } = this.server.services();

        const newMovie = await Movie.query().insertAndFetch(movie);

        // Notifier tous les utilisateurs du nouveau film
        const users = await User.query();
        await mailService.sendNewMovie(users, newMovie);

        return newMovie;
    }

    getAll() {

        const { Movie } = this.server.models();

        return Movie.query();
    }

    getById(id) {

        const { Movie } = this.server.models();

        return Movie.query().findById(id);
    }

    async update(id, movie) {

        const { Movie } = this.server.models();
        const { favoriteService, mailService } = this.server.services();

        const updatedMovie = await Movie.query().patchAndFetchById(id, movie);

        if (!updatedMovie) {
            throw Boom.notFound('Movie not found');
        }

        // Notifier les utilisateurs qui ont ce film en favoris
        const users = await favoriteService.getUsersByMovie(id);
        if (users.length > 0) {
            await mailService.sendMovieUpdated(users, updatedMovie);
        }

        return updatedMovie;
    }

    delete(id) {

        const { Movie } = this.server.models();

        return Movie.query().deleteById(id);
    }
};
