import { Carousel, CarouselContent, CarouselItem, CarouselPrevious, CarouselNext } from '@/components/ui/carousel';
import type { CreatedBy, Crew, GuestStar } from '@/types/themoviedbTypes';
import './styles.scss';
import PersonSVG from '../PlaceholderPersonSVG';
import ImageLoader from '../ImageLoader';
import { useCarouselPaging } from '@/hooks/useCarouselPaging';

// TODO: Move to centralized location
function getProfileImageJSX(personItem: CreatedBy | GuestStar | Crew) {
    return personItem.profile_path ?
        <ImageLoader
            src={`https://image.tmdb.org/t/p/w200${personItem.profile_path}`}
            alt={`Headshot of ${personItem.name}`}
            className='PeopleList-createdBy-image'
        />
        : <PersonSVG className='PeopleList-createdBy-image'/>;
}

interface PeopleListProps {
    peopleList: CreatedBy[] | GuestStar[] | Crew[];
    title: string;
    showCharacter?: boolean;
    showJob?: boolean;
}

export function PeopleCarousel(props: PeopleListProps) {
    // Arrow buttons and arrow keys page by what is actually visible, so no one gets skipped
    const paging = useCarouselPaging();
    return (
        <div className="PeopleList-createdBy" onKeyDownCapture={paging.onKeyDownCapture}>
            <h2 className="section-title">{props.title}</h2>
            <Carousel opts={{ align: 'start', dragFree: false, skipSnaps: true }} setApi={paging.setApi}>
                <CarouselContent >
                    {
                        props.peopleList.map((personItem, index) => {
                            return (
                                // Crew members can appear more than once (one entry per job), so the id alone isn't a unique key
                                <CarouselItem key={`${personItem.id}-${index}`} className="basis-auto text-center">
                                    <div className='PeopleList-createdBy-item flex flex-col items-center' style={{ '--i': Math.min(index, 8) } as React.CSSProperties}>
                                        {getProfileImageJSX(personItem)}
                                        <p className='PeopleList-createdBy-name'>{personItem.name}</p>

                                        {
                                            props.showCharacter &&
                                            (personItem as GuestStar).character &&
                                            <p className='PeopleList-createdBy-detail'>{(personItem as GuestStar).character}</p>
                                        }

                                        {
                                            props.showJob &&
                                            (personItem as Crew).job &&
                                            <p className='PeopleList-createdBy-detail'>{(personItem as Crew).job}</p>
                                        }

                                    </div>
                                </CarouselItem>


                            );
                        })

                    }
                </CarouselContent>
                <CarouselPrevious className='people-nav people-nav-prev' variant='ghost' onClick={paging.onPrevious} />
                <CarouselNext className='people-nav people-nav-next' variant='ghost' onClick={paging.onNext} />
            </Carousel>

        </div>
    );
}

export default function PeopleList(props: PeopleListProps) {
    const { peopleList } = props;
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
                            {getProfileImageJSX(personItem)}
                            <p className='PeopleList-createdBy-name'>{personItem.name}</p>

                            {
                                props.showCharacter &&
                                (personItem as GuestStar).character &&
                                <p className='PeopleList-createdBy-detail'>{(personItem as GuestStar).character}</p>
                            }

                            {
                                props.showJob &&
                                (personItem as Crew).job &&
                                <p className='PeopleList-createdBy-detail'>{(personItem as Crew).job}</p>
                            }

                        </div>
                    );
                })

            }

        </div>
    );
}
