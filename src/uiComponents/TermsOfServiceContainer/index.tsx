import { Helmet } from 'react-helmet-async';
import { useI18n } from '@/i18n';

function TermsOfServiceContainer() {
    const { t, locale } = useI18n();
    return (
        <div className="w-full md:w-[80%] m-auto pt-16 [&_section]:my-8 [&_section]:text-2xl [&_section]:bg-slate-950 [&_section]:mx-8 [&_section]:p-5 [&_h2]:text-4xl [&_h2]:pb-6 [&_li]:mb-3">
            <Helmet>
                <title>{t('tos.pageTitle')}</title>
            </Helmet>
            <h1 className="text-center">{t('tos.title')}</h1>

            {locale !== 'en' && <p className="text-center text-[16px] opacity-80 mt-4 px-6">{t('tos.translationNote')}</p>}

            <section>
                <h2>{t('tos.tldr')}</h2>

                <ul className="list-disc ps-5">
                    <li>
                        {t('tos.tldr1')}
                    </li>
                    <li>
                        {t('tos.tldr2')}
                    </li>
                    <li>
                        {t('tos.tldr3')}
                    </li>
                    <li>
                        {t('tos.tldr4')}
                    </li>
                    <li>
                        {t('tos.tldr5')}
                    </li>
                </ul>

            </section>

            <section className="[&_section]:p-0">
                <p>{t('tos.intro')}</p>

                <section>
                    <h2>{t('tos.s1.title')}</h2>
                    <ol>
                        <li>
                            {t('tos.s1.p1')}

                        </li>
                        <li>
                            {t('tos.s1.p2')}

                        </li>

                    </ol>
                </section>
                <section>
                    <h2>{t('tos.s2.title')}</h2>
                    <ol>
                        <li>
                            {t('tos.s2.p1')}
                        </li>
                        <li>
                            {t('tos.s2.p2')}

                        </li>
                    </ol>
                </section>

                <section>
                    <h2>{t('tos.s3.title')}</h2>
                    <ol>
                        <li>
                            {t('tos.s3.p1')}
                        </li>
                        <li>
                            {t('tos.s3.p2')}

                        </li>
                    </ol>
                </section>

                <section>
                    <h2>{t('tos.s4.title')}</h2>
                    <ol>
                        <li>
                            {t('tos.s4.p1')}
                        </li>
                        <li>
                            {t('tos.s4.p2')}

                        </li>
                    </ol>
                </section>
            </section>
        </div>
    );
}

export default TermsOfServiceContainer;