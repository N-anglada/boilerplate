'use strict';

const Nodemailer = require('nodemailer');
const { Service } = require('@hapipal/schmervice');

module.exports = class MailService extends Service {

    getTransporter() {

        if (!this._transporter) {

            this._transporter = Nodemailer.createTransport({
                host: process.env.MAIL_HOST || 'smtp.ethereal.email',
                port: process.env.MAIL_PORT || 587,
                auth: {
                    user: process.env.MAIL_USER,
                    pass: process.env.MAIL_PASS
                }
            });
        }

        return this._transporter;
    }

    async sendWelcome(user) {

        const transporter = await this.getTransporter();

        await transporter.sendMail({
            from: process.env.MAIL_FROM || 'noreply@iut-project.com',
            to: user.mail,
            subject: 'Bienvenue !',
            text: `Bonjour ${user.firstName} ${user.lastName}, bienvenue sur notre plateforme !`
        });
    }

    async sendNewMovie(users, movie) {

        const transporter = await this.getTransporter();

        for (const user of users) {

            await transporter.sendMail({
                from: process.env.MAIL_FROM || 'noreply@iut-project.com',
                to: user.mail,
                subject: `Nouveau film ajouté : ${movie.title}`,
                text: `Un nouveau film a été ajouté : ${movie.title} réalisé par ${movie.director}.`
            });
        }
    }

    async sendMovieUpdated(users, movie) {

        const transporter = await this.getTransporter();

        for (const user of users) {

            await transporter.sendMail({
                from: process.env.MAIL_FROM || 'noreply@iut-project.com',
                to: user.mail,
                subject: `Film modifié : ${movie.title}`,
                text: `Le film "${movie.title}" que vous avez en favoris a été modifié.`
            });
        }
    }

    async sendCsvExport(to, csvContent) {

        const transporter = await this.getTransporter();

        await transporter.sendMail({
            from: process.env.MAIL_FROM || 'noreply@iut-project.com',
            to,
            subject: 'Export CSV des films',
            text: 'Veuillez trouver en pièce jointe l\'export CSV des films.',
            attachments: [
                {
                    filename: 'movies.csv',
                    content: csvContent
                }
            ]
        });
    }
};
