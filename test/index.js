'use strict';

process.env.NODE_ENV = 'testing';

const Code = require('@hapi/code');
const Lab = require('@hapi/lab');
const Jwt = require('@hapi/jwt');
const Server = require('../server');
const Package = require('../package.json');

const { describe, it, before } = exports.lab = Lab.script();
const { expect } = Code;

// Helper pour générer un token JWT valide
const generateToken = (scope = ['user'], email = 'test@example.com') => {

    return Jwt.token.generate(
        {
            aud: 'urn:audience:iut',
            iss: 'urn:issuer:iut',
            firstName: 'Test',
            lastName: 'User',
            email,
            scope
        },
        {
            key: 'random_string',
            algorithm: 'HS512'
        },
        {
            ttlSec: 14400
        }
    );
};

// Serveur partagé initialisé une seule fois
let server;

const init = async () => {

    if (!server) {
        server = await Server.deployment();

        // Mock du mail service pour éviter l'envoi réel de mails
        const { mailService } = server.services();
        mailService.sendWelcome = async () => {};
        mailService.sendNewMovie = async () => {};
        mailService.sendMovieUpdated = async () => {};
        mailService.sendCsvExport = async () => {};
    }

    return server;
};

describe('Deployment', () => {

    before(async () => {

        await init();
    });

    it('registers the main plugin.', async () => {

        expect(server.registrations[Package.name]).to.exist();
    });
});

describe('User routes', () => {

    const userPayload = {
        firstName: 'John',
        lastName: 'Doe',
        password: 'password123',
        mail: 'john@example.com',
        username: 'johndoe'
    };

    before(async () => {

        await init();
    });

    describe('POST /user', () => {

        it('creates a new user', async () => {

            const res = await server.inject({
                method: 'POST',
                url: '/user',
                payload: userPayload
            });

            expect(res.statusCode).to.equal(200);

            const user = JSON.parse(res.payload);
            expect(user.firstName).to.equal('John');
            expect(user.lastName).to.equal('Doe');
            expect(user.mail).to.equal('john@example.com');
            expect(user.username).to.equal('johndoe');
            expect(user.id).to.exist();
        });

        it('returns 400 when firstName is too short', async () => {

            const res = await server.inject({
                method: 'POST',
                url: '/user',
                payload: { ...userPayload, firstName: 'Jo', mail: 'short@test.com', username: 'shortfn' }
            });

            expect(res.statusCode).to.equal(400);
        });

        it('returns 400 when password is too short', async () => {

            const res = await server.inject({
                method: 'POST',
                url: '/user',
                payload: { ...userPayload, password: '1234567', mail: 'pwd@test.com', username: 'shortpwd' }
            });

            expect(res.statusCode).to.equal(400);
        });

        it('returns 400 when mail is invalid', async () => {

            const res = await server.inject({
                method: 'POST',
                url: '/user',
                payload: { ...userPayload, mail: 'invalid-mail', username: 'badmail' }
            });

            expect(res.statusCode).to.equal(400);
        });

        it('returns 400 when required fields are missing', async () => {

            const res = await server.inject({
                method: 'POST',
                url: '/user',
                payload: { firstName: 'John' }
            });

            expect(res.statusCode).to.equal(400);
        });
    });

    describe('POST /user/login', () => {

        it('returns a JWT token with valid credentials', async () => {

            const res = await server.inject({
                method: 'POST',
                url: '/user/login',
                payload: {
                    mail: 'john@example.com',
                    password: 'password123'
                }
            });

            expect(res.statusCode).to.equal(200);
            expect(res.payload).to.be.a.string();
            expect(res.payload.length).to.be.greaterThan(0);
        });

        it('returns 401 with wrong password', async () => {

            const res = await server.inject({
                method: 'POST',
                url: '/user/login',
                payload: {
                    mail: 'john@example.com',
                    password: 'wrongpassword'
                }
            });

            expect(res.statusCode).to.equal(401);
        });

        it('returns 401 with non-existent email', async () => {

            const res = await server.inject({
                method: 'POST',
                url: '/user/login',
                payload: {
                    mail: 'nobody@example.com',
                    password: 'password123'
                }
            });

            expect(res.statusCode).to.equal(401);
        });
    });

    describe('GET /users', () => {

        it('returns 401 without authentication', async () => {

            const res = await server.inject({
                method: 'GET',
                url: '/users'
            });

            expect(res.statusCode).to.equal(401);
        });

        it('returns users list with valid token', async () => {

            const token = generateToken(['user']);
            const res = await server.inject({
                method: 'GET',
                url: '/users',
                headers: {
                    authorization: `Bearer ${token}`
                }
            });

            expect(res.statusCode).to.equal(200);

            const users = JSON.parse(res.payload);
            expect(users).to.be.an.array();
            expect(users.length).to.be.greaterThan(0);
        });
    });

    describe('PATCH /user/{id}', () => {

        it('returns 403 without admin scope', async () => {

            const token = generateToken(['user']);
            const res = await server.inject({
                method: 'PATCH',
                url: '/user/1',
                headers: {
                    authorization: `Bearer ${token}`
                },
                payload: { firstName: 'Jane' }
            });

            expect(res.statusCode).to.equal(403);
        });

        it('updates user with admin scope', async () => {

            const token = generateToken(['admin']);
            const res = await server.inject({
                method: 'PATCH',
                url: '/user/1',
                headers: {
                    authorization: `Bearer ${token}`
                },
                payload: { firstName: 'Jane' }
            });

            expect(res.statusCode).to.equal(200);

            const user = JSON.parse(res.payload);
            expect(user.firstName).to.equal('Jane');
        });
    });

    describe('DELETE /user/{id}', () => {

        it('returns 403 without admin scope', async () => {

            const token = generateToken(['user']);
            const res = await server.inject({
                method: 'DELETE',
                url: '/user/999',
                headers: {
                    authorization: `Bearer ${token}`
                }
            });

            expect(res.statusCode).to.equal(403);
        });
    });
});

describe('Movie routes', () => {

    let createdMovieId;

    const moviePayload = {
        title: 'Inception',
        description: 'A mind-bending thriller by Christopher Nolan',
        releaseDate: '2010-07-16',
        director: 'Christopher Nolan'
    };

    before(async () => {

        await init();
    });

    describe('POST /movie', () => {

        it('returns 401 without authentication', async () => {

            const res = await server.inject({
                method: 'POST',
                url: '/movie',
                payload: moviePayload
            });

            expect(res.statusCode).to.equal(401);
        });

        it('returns 403 with user scope', async () => {

            const token = generateToken(['user']);
            const res = await server.inject({
                method: 'POST',
                url: '/movie',
                headers: {
                    authorization: `Bearer ${token}`
                },
                payload: moviePayload
            });

            expect(res.statusCode).to.equal(403);
        });

        it('creates a movie with admin scope', async () => {

            const token = generateToken(['admin']);
            const res = await server.inject({
                method: 'POST',
                url: '/movie',
                headers: {
                    authorization: `Bearer ${token}`
                },
                payload: moviePayload
            });

            expect(res.statusCode).to.equal(200);

            const movie = JSON.parse(res.payload);
            expect(movie.title).to.equal('Inception');
            expect(movie.director).to.equal('Christopher Nolan');
            expect(movie.id).to.exist();
            createdMovieId = movie.id;
        });

        it('returns 400 when required fields are missing', async () => {

            const token = generateToken(['admin']);
            const res = await server.inject({
                method: 'POST',
                url: '/movie',
                headers: {
                    authorization: `Bearer ${token}`
                },
                payload: { title: 'Incomplete' }
            });

            expect(res.statusCode).to.equal(400);
        });
    });

    describe('GET /movies', () => {

        it('returns 401 without authentication', async () => {

            const res = await server.inject({
                method: 'GET',
                url: '/movies'
            });

            expect(res.statusCode).to.equal(401);
        });

        it('returns movies list with user scope', async () => {

            const token = generateToken(['user']);
            const res = await server.inject({
                method: 'GET',
                url: '/movies',
                headers: {
                    authorization: `Bearer ${token}`
                }
            });

            expect(res.statusCode).to.equal(200);

            const movies = JSON.parse(res.payload);
            expect(movies).to.be.an.array();
            expect(movies.length).to.be.greaterThan(0);
        });
    });

    describe('PATCH /movie/{id}', () => {

        it('returns 403 with user scope', async () => {

            const token = generateToken(['user']);
            const res = await server.inject({
                method: 'PATCH',
                url: '/movie/1',
                headers: {
                    authorization: `Bearer ${token}`
                },
                payload: { title: 'Inception 2' }
            });

            expect(res.statusCode).to.equal(403);
        });

        it('updates a movie with admin scope', async () => {

            const token = generateToken(['admin']);
            const res = await server.inject({
                method: 'PATCH',
                url: `/movie/${createdMovieId}`,
                headers: {
                    authorization: `Bearer ${token}`
                },
                payload: { title: 'Inception Updated' }
            });

            expect(res.statusCode).to.equal(200);

            const movie = JSON.parse(res.payload);
            expect(movie.title).to.equal('Inception Updated');
        });
    });

    describe('DELETE /movie/{id}', () => {

        it('returns 403 with user scope', async () => {

            const token = generateToken(['user']);
            const res = await server.inject({
                method: 'DELETE',
                url: `/movie/${createdMovieId}`,
                headers: {
                    authorization: `Bearer ${token}`
                }
            });

            expect(res.statusCode).to.equal(403);
        });

        it('deletes a movie with admin scope', async () => {

            const token = generateToken(['admin']);
            const res = await server.inject({
                method: 'DELETE',
                url: `/movie/${createdMovieId}`,
                headers: {
                    authorization: `Bearer ${token}`
                }
            });

            expect(res.statusCode).to.equal(204);
        });
    });
});

describe('Favorite routes', () => {

    let userId;
    let movieId;

    before(async () => {

        await init();

        // Créer un utilisateur pour les favoris
        const userRes = await server.inject({
            method: 'POST',
            url: '/user',
            payload: {
                firstName: 'Fav',
                lastName: 'Tester',
                password: 'password123',
                mail: 'fav@test.com',
                username: 'favtester'
            }
        });
        userId = JSON.parse(userRes.payload).id;

        // Créer un film pour les favoris
        const adminToken = generateToken(['admin']);
        const movieRes = await server.inject({
            method: 'POST',
            url: '/movie',
            headers: {
                authorization: `Bearer ${adminToken}`
            },
            payload: {
                title: 'The Matrix',
                description: 'A sci-fi classic',
                releaseDate: '1999-03-31',
                director: 'The Wachowskis'
            }
        });
        movieId = JSON.parse(movieRes.payload).id;
    });

    describe('POST /user/{id}/favorite', () => {

        it('adds a movie to favorites', async () => {

            const token = generateToken(['user']);
            const res = await server.inject({
                method: 'POST',
                url: `/user/${userId}/favorite`,
                headers: {
                    authorization: `Bearer ${token}`
                },
                payload: { movieId }
            });

            expect(res.statusCode).to.equal(200);

            const favorite = JSON.parse(res.payload);
            expect(favorite.userId).to.equal(userId);
            expect(favorite.movieId).to.equal(movieId);
        });

        it('returns 409 when movie already in favorites', async () => {

            const token = generateToken(['user']);
            const res = await server.inject({
                method: 'POST',
                url: `/user/${userId}/favorite`,
                headers: {
                    authorization: `Bearer ${token}`
                },
                payload: { movieId }
            });

            expect(res.statusCode).to.equal(409);
        });

        it('returns 404 when movie does not exist', async () => {

            const token = generateToken(['user']);
            const res = await server.inject({
                method: 'POST',
                url: `/user/${userId}/favorite`,
                headers: {
                    authorization: `Bearer ${token}`
                },
                payload: { movieId: 99999 }
            });

            expect(res.statusCode).to.equal(404);
        });
    });

    describe('GET /user/{id}/favorites', () => {

        it('returns favorite movies', async () => {

            const token = generateToken(['user']);
            const res = await server.inject({
                method: 'GET',
                url: `/user/${userId}/favorites`,
                headers: {
                    authorization: `Bearer ${token}`
                }
            });

            expect(res.statusCode).to.equal(200);

            const favorites = JSON.parse(res.payload);
            expect(favorites).to.be.an.array();
            expect(favorites.length).to.equal(1);
            expect(favorites[0].title).to.equal('The Matrix');
        });
    });

    describe('DELETE /user/{id}/favorite/{movieId}', () => {

        it('returns 404 when movie not in favorites', async () => {

            const token = generateToken(['user']);
            const res = await server.inject({
                method: 'DELETE',
                url: `/user/${userId}/favorite/99999`,
                headers: {
                    authorization: `Bearer ${token}`
                }
            });

            expect(res.statusCode).to.equal(404);
        });

        it('removes a movie from favorites', async () => {

            const token = generateToken(['user']);
            const res = await server.inject({
                method: 'DELETE',
                url: `/user/${userId}/favorite/${movieId}`,
                headers: {
                    authorization: `Bearer ${token}`
                }
            });

            expect(res.statusCode).to.equal(204);
        });

        it('returns empty favorites after removal', async () => {

            const token = generateToken(['user']);
            const res = await server.inject({
                method: 'GET',
                url: `/user/${userId}/favorites`,
                headers: {
                    authorization: `Bearer ${token}`
                }
            });

            expect(res.statusCode).to.equal(200);

            const favorites = JSON.parse(res.payload);
            expect(favorites).to.be.an.array();
            expect(favorites.length).to.equal(0);
        });
    });
});
