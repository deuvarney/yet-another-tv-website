import { Carousel, CarouselContent, CarouselItem, CarouselPrevious, CarouselNext } from '@/components/ui/carousel';
import { jobLabel, type PersonCard } from '@/utils/credits';
import './styles.scss';
import PersonSVG from '../PlaceholderPersonSVG';
import ImageLoader from '../ImageLoader';
import { useCarouselPaging } from '@/hooks/useCarouselPaging';
import { useI18n } from '@/i18n';

// TODO: Move to centralized location
function ProfileImage({ personItem }: { personItem: PersonCard }) {
    const { t } = useI18n();
    return personItem.profile_path ?
        <ImageLoader
            src={`https://image.tmdb.org/t/p/w200${personItem.profile_path}`}
            alt={t('people.headshotAlt', { name: personItem.name })}
            className='PeopleList-createdBy-image'
        />
        : <PersonSVG className='PeopleList-createdBy-image'/>;
}

interface PeopleListProps {
    peopleList: PersonCard[];
    title: string;
    showCharacter?: boolean;
    showJob?: boolean;
    /** Show "62 episodes" under each person (when they are credited on more than one) */
    showEpisodes?: boolean;
}

export function PeopleCarousel(props: PeopleListProps) {
    // Arrow buttons and arrow keys page by what is actually visible, so no one gets skipped
    const paging = useCarouselPaging();
    const { t } = useI18n();
    return (
        <div className="PeopleList-createdBy" onKeyDownCapture={paging.onKeyDownCapture}>
            <h2 className="section-title">{props.title}</h2>
            <Carousel aria-label={props.title} opts={{ align: 'start', dragFree: false, skipSnaps: true }} setApi={paging.setApi}>
                <CarouselContent >
                    {
                        props.peopleList.map((personItem, index) => {
                            return (
                                // Crew members can appear more than once (one entry per job), so the id alone isn't a unique key
                                <CarouselItem key={`${personItem.id}-${index}`} className="basis-auto text-center">
                                    <div className='PeopleList-createdBy-item flex flex-col items-center' style={{ '--i': Math.min(index, 8) } as React.CSSProperties}>
                                        <ProfileImage personItem={personItem} />
                                        <p className='PeopleList-createdBy-name'>{personItem.name}</p>

                                        {
                                            props.showCharacter &&
                                            personItem.character &&
                                            <p className='PeopleList-createdBy-detail'>{personItem.character}</p>
                                        }

                                        {
                                            props.showJob &&
                                            personItem.job &&
                                            <p className='PeopleList-createdBy-detail'>{jobLabel(personItem.job, t)}</p>
                                        }

                                        {!!props.showEpisodes && !!personItem.episodeCount && personItem.episodeCount > 1 &&
                                            <p className='PeopleList-createdBy-episodes'>{t('season.episodeCount', { count: personItem.episodeCount })}</p>
                                        }

                                    </div>
                                </CarouselItem>


                            );
                        })

                    }
                </CarouselContent>
                <CarouselPrevious className='people-nav people-nav-prev translate-y-0' variant='ghost' onClick={paging.onPrevious} />
                <CarouselNext className='people-nav people-nav-next translate-y-0' variant='ghost' onClick={paging.onNext} />
            </Carousel>

        </div>
    );
}

export default function PeopleList(props: PeopleListProps) {
    const { peopleList } = props;
    const { t } = useI18n();
    if (!peopleList.length) {
        return null;
    }

    return (
        // TODO: Create a stylesheet
        <div className="PeopleList-createdBy">
            <h2 className="section-title">{props.title}</h2>
            {
                peopleList.map((personItem) => {
                    return (
                        <div key={personItem.id} className='PeopleList-createdBy-item'>
                            <ProfileImage personItem={personItem} />
                            <p className='PeopleList-createdBy-name'>{personItem.name}</p>

                            {
                                props.showCharacter &&
                                personItem.character &&
                                <p className='PeopleList-createdBy-detail'>{personItem.character}</p>
                            }

                            {
                                props.showJob &&
                                personItem.job &&
                                <p className='PeopleList-createdBy-detail'>{jobLabel(personItem.job, t)}</p>
                            }

                        </div>
                    );
                })

            }

        </div>
    );
}

/** The rest of the cast beyond the carousel: a compact list that opens on demand */
export function FullCastList(props: { people: PersonCard[] }) {
    const { t } = useI18n();
    if (!props.people.length) { return null; }
    return (
        <details className="full-cast">
            <summary>
                <span>{t('people.showFullCast')}</span>
                <span className="full-cast-count">{t('people.more', { count: props.people.length })}</span>
            </summary>
            <ul className="full-cast-list">
                {props.people.map((person, index) => (
                    <li key={`${person.id}-${index}`}>
                        <span className="full-cast-name">{person.name}</span>
                        <span className="full-cast-role">{person.character}</span>
                        {!!person.episodeCount && person.episodeCount > 1 && <span className="full-cast-episodes">{t('people.episodesShort', { count: person.episodeCount })}</span>}
                    </li>
                ))}
            </ul>
        </details>
    );
}
